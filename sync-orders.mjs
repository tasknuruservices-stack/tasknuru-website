import { getDatabase } from "@netlify/database";
import { createHash, timingSafeEqual } from "node:crypto";
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const digest=(value,pepper)=>createHash("sha256").update(`${pepper}:${String(value).replace(/\D/g,"")}`).digest("hex");
const same=(a,b)=>{const x=Buffer.from(String(a));const y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)};
const clean=(v,max=120)=>String(v??"").trim().slice(0,max);
export default async (request)=>{
 if(request.method!=="POST")return json({message:"Method not allowed."},405);
 const token=process.env.TASKNURU_SYNC_TOKEN,pepper=process.env.TASKNURU_PHONE_PEPPER;
 if(!token||!pepper)return json({message:"Sync is not configured."},503);
 const auth=request.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer ")||!same(auth.slice(7),token))return json({message:"Unauthorised."},401);
 let body;try{body=await request.json()}catch{return json({message:"Invalid JSON."},400)}
 if(!Array.isArray(body.orders)||body.orders.length>1000)return json({message:"Expected an orders array (maximum 1000)."},400);
 try{
  const db=getDatabase();let saved=0;
  for(const item of body.orders){
   const reference=clean(item.reference,80),phone=String(item.phone||"").replace(/\D/g,"");
   if(!reference||phone.length<7||phone.length>15)continue;
   const service=clean(item.service,100)||"TaskNuru service",status=clean(item.status,40)||"PENDING",payment=clean(item.paymentStatus,40)||"UNKNOWN";
   const created=item.createdAt?new Date(item.createdAt):new Date();
   const createdAt=Number.isNaN(created.getTime())?new Date():created;
   await db.sql`INSERT INTO tasknuru_tracking_orders (order_reference, phone_hash, service, status, payment_status, created_at, updated_at) VALUES (${reference},${digest(phone,pepper)},${service},${status},${payment},${createdAt.toISOString()},NOW()) ON CONFLICT (order_reference) DO UPDATE SET phone_hash=EXCLUDED.phone_hash, service=EXCLUDED.service, status=EXCLUDED.status, payment_status=EXCLUDED.payment_status, created_at=EXCLUDED.created_at, updated_at=NOW()`;
   if(Array.isArray(item.history))for(const ev of item.history.slice(-30)){
    const eventStatus=clean(ev.status,40);if(!eventStatus)continue;
    const eventAt=ev.date||ev.createdAt||createdAt.toISOString();
    await db.sql`INSERT INTO tasknuru_tracking_events (order_reference,status,event_at) VALUES (${reference},${eventStatus},${eventAt}) ON CONFLICT DO NOTHING`;
   }
   saved++;
  }
  return json({ok:true,synced:saved});
 }catch(error){console.error("Order sync failed",error);return json({message:"Could not sync orders."},500)}
};
