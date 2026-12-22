const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
exports.handler=async(event)=>{
  if(event.httpMethod!=="GET")return{statusCode:405,headers,body:JSON.stringify({error:"Method not allowed"})};
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return{statusCode:503,headers,body:JSON.stringify({error:"Tracking backend is not configured. Please contact Aero Seva."})};
  const bill=(event.queryStringParameters?.bill||"").trim();
  if(!bill||bill.length>80)return{statusCode:400,headers,body:JSON.stringify({error:"Enter a valid Aero Seva bill number."})};
  try{
    const q=`${url}/rest/v1/shipments?bill_number=eq.${encodeURIComponent(bill)}&select=bill_number,destination,carrier,awb,status,location,message,updated_at&limit=1`;
    const r=await fetch(q,{headers:{apikey:key,Authorization:`Bearer ${key}`}});
    if(!r.ok)throw new Error("Database lookup failed");
    const rows=await r.json();
    return{statusCode:200,headers,body:JSON.stringify({shipment:rows[0]||null})};
  }catch(e){return{statusCode:502,headers,body:JSON.stringify({error:"Could not retrieve tracking information right now."})};}
};
