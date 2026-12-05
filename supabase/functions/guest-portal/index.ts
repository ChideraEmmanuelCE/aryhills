import { createClient } from "npm:@supabase/supabase-js@2";
const allowed=new Set(["https://aryhills.com","https://www.aryhills.com"]);
const preview=/^https:\/\/aryhills-hotel-[a-z0-9-]+\.vercel\.app$/;
const headers=(origin:string|null)=>({"Access-Control-Allow-Origin":origin||"https://aryhills.com","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json"});
const reply=(body:unknown,status:number,origin:string|null)=>new Response(JSON.stringify(body),{status,headers:headers(origin)});
const digits=(s:string)=>s.replace(/\D/g,"");
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 if(req.method==="OPTIONS")return new Response("ok",{headers:headers(origin)});
 if(req.method!=="POST")return reply({error:"Method not allowed."},405,origin);
 if(!origin||(!allowed.has(origin)&&!preview.test(origin)))return reply({error:"Request origin not allowed."},403,origin);
 try{
  const body=await req.json(),url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return reply({error:"Guest services are temporarily unavailable."},503,origin);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  if(body.action==="availability"){
   const start=String(body.check_in||""),end=String(body.check_out||""),today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
   if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||end<=start||start<today)return reply({error:"Choose valid future dates."},400,origin);
   const [types,rooms,overlapping,unassigned,allAssignments]=await Promise.all([
    db.from("room_types").select("id,name,base_rate").eq("is_active",true).order("name"),
    db.from("rooms").select("id,room_number,room_type_id,status,floor_label").order("room_number"),
    db.from("reservations").select("id,room_id,room_type_id,status,check_in,check_out").lt("check_in",end).gt("check_out",start).in("status",["pending","confirmed","checked_in"]),
    db.from("reservations").select("id,room_type_id,status,check_in,check_out").is("room_id",null).lt("check_in",end).gt("check_out",start).in("status",["pending","confirmed","checked_in"]),
    db.from("reservations").select("id,room_id,status,check_in,check_out").not("room_id","is",null).in("status",["pending","confirmed","checked_in"])
   ]);
   if(types.error||rooms.error||overlapping.error||unassigned.error||allAssignments.error)throw new Error("Availability could not be checked.");
   if(!types.data?.length||!rooms.data?.length)return reply({inventory_configured:false,room_types:[],available_rooms:[]},200,origin);
   const reservedByRoom=new Map();
   for(const reservation of allAssignments.data||[]){const list=reservedByRoom.get(reservation.room_id)||[];list.push(reservation);reservedByRoom.set(reservation.room_id,list);}
   const blockedStatus=new Set(["maintenance","out_of_service","cleaning"]);
   const overlapIds=new Set((overlapping.data||[]).filter(r=>r.room_id).map(r=>r.room_id));
   const availableRooms=(rooms.data||[]).filter(room=>{
    if(blockedStatus.has(room.status)||room.status==="occupied"||overlapIds.has(room.id))return false;
    const linked=reservedByRoom.get(room.id)||[];
    // A reserved room may be sold before a later stay, but not after a stay that has not been checked out.
    if(room.status==="reserved"){
     if(linked.length===0)return false;
     if(linked.some(reservation=>reservation.check_out<=start))return false;
     if(!linked.every(reservation=>reservation.check_in>=end))return false;
    }
    return true;
   }).map(room=>({id:room.id,room_number:room.room_number,room_type_id:room.room_type_id,floor_label:room.floor_label}));
   const result=types.data.map(t=>{
    const available=availableRooms.filter(r=>r.room_type_id===t.id);
    const pendingType=(unassigned.data||[]).filter(r=>r.room_type_id===t.id).length;
    return {id:t.id,name:t.name,rate:t.base_rate,available_rooms:Math.max(0,available.length-pendingType),rooms:pendingType===0?available:[],room_assignment_pending:pendingType>0};
   });
   return reply({inventory_configured:true,room_types:result,available_rooms:availableRooms},200,origin);
  }
  if(["track_booking","submit_review"].includes(body.action)){
   const ref=String(body.reference||"").trim().toUpperCase().slice(0,24),phone=digits(String(body.phone||""));
   if(!ref||phone.length<7)return reply({error:"Enter the booking reference and booking phone number."},400,origin);
   const {data:r,error}=await db.from("reservations").select("id,confirmation_code,check_in,check_out,status,room_type:room_types(name),guest:guests(first_name,phone)").eq("confirmation_code",ref).maybeSingle();
   if(error||!r||digits(r.guest?.phone||"")!==phone)return reply({error:"We couldn't verify those booking details. Check the reference and phone number."},404,origin);
   if(body.action==="track_booking")return reply({booking:{reference:r.confirmation_code,check_in:r.check_in,check_out:r.check_out,status:r.status,room_type:r.room_type?.name||"Room to be confirmed"}},200,origin);
   if(r.status!=="checked_out")return reply({error:"A review can be submitted after the stay has been completed and checked out."},409,origin);
   const rating=Number(body.rating),review=String(body.text||body.review||"").trim().slice(0,1200);
   if(!Number.isInteger(rating)||rating<1||rating>5||review.length<12)return reply({error:"Choose a rating and write at least 12 characters."},400,origin);
   const {error:insertError}=await db.from("guest_reviews").insert({reservation_id:r.id,display_name:r.guest?.first_name||"Aryhills guest",rating,review,status:"pending"});
   if(insertError?.code==="23505")return reply({error:"A review has already been submitted for this reservation."},409,origin);
   if(insertError)throw insertError;
   return reply({ok:true},201,origin);
  }
  return reply({error:"Unknown guest service action."},400,origin);
 }catch(e){console.error("guest portal error",e);return reply({error:"We couldn't complete that request. Please try again or contact the hotel."},500,origin);}
});
