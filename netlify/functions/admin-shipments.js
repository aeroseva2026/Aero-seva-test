const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
async function fail(status,error){return{statusCode:status,headers,body:JSON.stringify({error})};}
exports.handler=async(event)=>{
  const url=process.env.SUPABASE_URL,service=process.env.SUPABASE_SERVICE_ROLE_KEY,anon=process.env.SUPABASE_ANON_KEY;
  if(!url||!service||!anon)return fail(503,"Server configuration is incomplete. Add the three Supabase environment variables in Netlify.");
  const token=(event.headers.authorization||event.headers.Authorization||"").replace(/^Bearer\s+/i,"");
  if(!token)return fail(401,"Please sign in again.");
  try{
    const auth=await fetch(`${url}/auth/v1/user`,{headers:{apikey:anon,Authorization:`Bearer ${token}`}});
    if(!auth.ok)return fail(401,"Your session is invalid or expired. Please sign in again.");
    const user=await auth.json();
    if(user?.app_metadata?.role!=="admin")return fail(403,"This account is not authorized as an Aero Seva administrator.");
    const restHeaders={apikey:service,Authorization:`Bearer ${service}`,"Content-Type":"application/json"};
    if(event.httpMethod==="GET"){
      const r=await fetch(`${url}/rest/v1/shipments?select=bill_number,customer_name,destination,carrier,awb,status,location,message,updated_at&order=updated_at.desc`,{headers:restHeaders});
      if(!r.ok)throw new Error("Unable to load shipments");
      return{statusCode:200,headers,body:JSON.stringify({shipments:await r.json()})};
    }
    const body=JSON.parse(event.body||"{}");
    if(event.httpMethod==="POST"){
      const s=body.shipment||{};
      for(const f of ["bill_number","carrier","awb"])if(!String(s[f]||"").trim())return fail(400,`Missing required field: ${f}`);
      const payload={bill_number:String(s.bill_number).trim(),customer_name:s.customer_name||null,destination:s.destination||null,carrier:s.carrier,awb:String(s.awb).trim(),status:s.status||"Shipment Booked",location:s.location||null,message:s.message||null,updated_at:new Date().toISOString()};
      const r=await fetch(`${url}/rest/v1/shipments?on_conflict=bill_number`,{method:"POST",headers:{...restHeaders,Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(payload)});
      if(!r.ok)throw new Error("Unable to save shipment. Check the database schema.");
      return{statusCode:200,headers,body:JSON.stringify({ok:true})};
    }
    if(event.httpMethod==="DELETE"){
      const bill=String(body.bill_number||"").trim();if(!bill)return fail(400,"Bill number is required.");
      const r=await fetch(`${url}/rest/v1/shipments?bill_number=eq.${encodeURIComponent(bill)}`,{method:"DELETE",headers:restHeaders});
      if(!r.ok)throw new Error("Unable to delete shipment.");
      return{statusCode:200,headers,body:JSON.stringify({ok:true})};
    }
    return fail(405,"Method not allowed");
  }catch(e){return fail(502,e.message||"Admin request failed.");}
};
