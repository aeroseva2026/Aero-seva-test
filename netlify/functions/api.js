const headers = { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' };
const reply = (statusCode, obj) => ({ statusCode, headers, body: JSON.stringify(obj) });
const clean = (v, max=300) => String(v ?? '').trim().slice(0,max);
const env = () => ({ url:(process.env.SUPABASE_URL||'').replace(/\/$/,''), key:process.env.SUPABASE_SERVICE_ROLE_KEY||'' });
async function sb(path, method='GET', body, prefer='return=representation') {
  const {url,key}=env();
  if (!url || !key) throw new Error('Server configuration is incomplete. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Netlify.');
  const r=await fetch(url+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:prefer},body:body===undefined?undefined:JSON.stringify(body)});
  const raw=await r.text(); let data=null;
  try { data=raw?JSON.parse(raw):null; } catch { throw new Error('Database returned an invalid response. Check the Supabase table and API configuration.'); }
  if(!r.ok) throw new Error(data?.message||data?.details||data?.hint||'Database request failed.');
  return data;
}
function allowedEmails(){return (process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);}
function isAdminEmail(email){const a=allowedEmails();return a.length>0&&a.includes(String(email||'').toLowerCase());}
async function authRequest(path,method,payload){const {url,key}=env();if(!url||!key)throw Error('Supabase setup is incomplete.');const authKey=process.env.SUPABASE_ANON_KEY||key;const r=await fetch(url+'/auth/v1/'+path,{method,headers:{apikey:authKey,'Content-Type':'application/json'},body:JSON.stringify(payload)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.msg||j.message||j.error_description||'Authentication request failed.');return j;}
async function userFromToken(event){const token=(event.headers.authorization||event.headers.Authorization||'').replace(/^Bearer\s+/i,'');if(!token)throw Error('Please sign in again.');const {url,key}=env();const r=await fetch(url+'/auth/v1/user',{headers:{apikey:process.env.SUPABASE_ANON_KEY||key,Authorization:'Bearer '+token}});if(!r.ok)throw Error('Your admin session is invalid. Please sign in again.');const user=await r.json();if(!isAdminEmail(user.email))throw Error('This account is not authorized for Aero Seva administration.');return user;}
exports.handler=async event=>{
 if(event.httpMethod==='OPTIONS')return {statusCode:204,headers:{...headers,'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Allow-Methods':'GET,POST,OPTIONS'},body:''};
 try {
  const q=event.queryStringParameters||{}, action=q.action||''; let body={};
  if(event.body){try{body=JSON.parse(event.body)}catch{return reply(400,{ok:false,message:'Invalid request body.'});}}
  if(action==='login'&&event.httpMethod==='POST'){const email=clean(body.email,200).toLowerCase();if(!isAdminEmail(email))return reply(403,{ok:false,message:'This email is not approved for Aero Seva admin access.'});const j=await authRequest('token?grant_type=password','POST',{email,password:String(body.password||'')});return reply(200,{ok:true,session:{access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at}});}
  if(action==='signup'&&event.httpMethod==='POST'){const email=clean(body.email,200).toLowerCase();if(!isAdminEmail(email))return reply(403,{ok:false,message:'This email is not approved for admin access.'});if(String(body.password||'').length<8)return reply(400,{ok:false,message:'Password must contain at least 8 characters.'});const red=clean(body.redirectTo,500);await authRequest('signup'+(red?'?redirect_to='+encodeURIComponent(red):''),'POST',{email,password:String(body.password)});return reply(200,{ok:true,message:'Account request submitted. Check your email if confirmation is enabled.'});}
  if(action==='forgot-password'&&event.httpMethod==='POST'){const email=clean(body.email,200).toLowerCase();const red=clean(body.redirectTo,500);if(!isAdminEmail(email))return reply(200,{ok:true,message:'If this approved email has an account, a recovery email will be sent.'});await authRequest('recover'+(red?'?redirect_to='+encodeURIComponent(red):''),'POST',{email});return reply(200,{ok:true,message:'If this email has an account, a secure recovery link has been sent.'});}
  if(action==='update-password'&&event.httpMethod==='POST'){if(String(body.password||'').length<8)return reply(400,{ok:false,message:'Password must contain at least 8 characters.'});await userFromToken(event);const {url,key}=env();const token=(event.headers.authorization||event.headers.Authorization||'').replace(/^Bearer\s+/i,'');const r=await fetch(url+'/auth/v1/user',{method:'PUT',headers:{apikey:process.env.SUPABASE_ANON_KEY||key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({password:String(body.password)})});const j=await r.json().catch(()=>({}));if(!r.ok)return reply(400,{ok:false,message:j.msg||j.message||'Could not update password.'});return reply(200,{ok:true});}
  if(action==='track'&&event.httpMethod==='GET'){
   const bill=clean(q.bill,60);if(!bill)return reply(400,{ok:false,message:'Enter your Aero Seva bill number.'});
   const rows=await sb('shipment_mappings?bill_no=eq.'+encodeURIComponent(bill)+'&select=bill_no,carrier,awb,created_at,updated_at&limit=1');
   if(!rows?.length)return reply(404,{ok:false,message:'No tracking mapping found for this Aero Seva bill number. Please check the number or contact Aero Seva.'});
   return reply(200,{ok:true,mapping:rows[0],live_tracking:false,message:'Your courier mapping is available. Live tracking will appear here after the courier API connection is activated.'});
  }
  if(action.startsWith('admin-')){
   await userFromToken(event);
   if(action==='admin-mappings'&&event.httpMethod==='GET'){const mappings=await sb('shipment_mappings?select=*&order=created_at.desc&limit=1000');return reply(200,{ok:true,mappings});}
   if(action==='admin-save-mapping'&&event.httpMethod==='POST'){
    const record={bill_no:clean(body.bill_no,60),carrier:clean(body.carrier,40),awb:clean(body.awb,120),updated_at:new Date().toISOString()};
    if(!record.bill_no||!record.carrier||!record.awb)return reply(400,{ok:false,message:'Bill number, courier partner and AWB number are all required.'});
    const rows=body.id
      ? await sb('shipment_mappings?id=eq.'+encodeURIComponent(clean(body.id,80)),'PATCH',record)
      : await sb('shipment_mappings?on_conflict=bill_no','POST',record,'resolution=merge-duplicates,return=representation');
    return reply(200,{ok:true,mapping:rows?.[0]||record});
   }
   if(action==='admin-delete-mapping'&&event.httpMethod==='POST'){if(!body.id)return reply(400,{ok:false,message:'Missing mapping ID.'});await sb('shipment_mappings?id=eq.'+encodeURIComponent(body.id),'DELETE',undefined,'return=minimal');return reply(200,{ok:true});}
  }
  return reply(404,{ok:false,message:'Unknown action.'});
 } catch(e){return reply(500,{ok:false,message:e.message||'Unexpected server error.'});}
};
