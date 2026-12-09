import { createClient } from "npm:@supabase/supabase-js@2";
const allowed=new Set(["https://aryhills.com","https://www.aryhills.com","https://aryhills.vercel.app"]);
const preview=/^https:\/\/aryhills(?:-[a-z0-9-]+)?-lh-8d1a\.vercel\.app$/;
const originAllowed=(origin:string|null)=>!!origin&&(allowed.has(origin)||preview.test(origin));
const headers=(origin:string|null)=>({"Access-Control-Allow-Origin":originAllowed(origin)?origin!:"https://aryhills.com","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json"});
const reply=(body:unknown,status:number,origin:string|null)=>new Response(JSON.stringify(body),{status,headers:headers(origin)});
const digits=(s:string)=>s.replace(/\D/g,"");
const canonicalPhone=(value:string)=>{let valueDigits=digits(value);if(valueDigits.startsWith("00"))valueDigits=valueDigits.slice(2);if(valueDigits.startsWith("234"))valueDigits=valueDigits.slice(3);if(valueDigits.startsWith("0")&&valueDigits.length===11)valueDigits=valueDigits.slice(1);return valueDigits;};
const hashIp=async(ip:string,salt:string)=>{const bytes=new TextEncoder().encode(ip+"|"+salt);const digest=await crypto.subtle.digest("SHA-256",bytes);return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("");};
const validDate=(value:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(value+"T00:00:00Z");return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;};
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 if(req.method==="OPTIONS")return new Response("ok",{status:originAllowed(origin)?200:403,headers:headers(origin)});
 if(req.method!=="POST")return reply({error:"Method not allowed."},405,origin);
 if(!originAllowed(origin))return reply({error:"Request origin not allowed."},403,origin);
 try{
  const body=await req.json(),url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return reply({error:"Guest services are temporarily unavailable."},503,origin);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const action=String(body.action||"");
  const limits:Record<string,number>={availability:30,track_booking:8,submit_review:4,ari_context:600,ari_admin_context:300,ari_log:300};
  const limit=limits[action];
  if(!limit)return reply({error:"Unknown guest service action."},400,origin);
  const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  const ipHash=await hashIp(ip,key+"|"+action);
  const bucketStart=new Date(Math.floor(Date.now()/3600000)*3600000).toISOString();
  const {data:ipAllowed,error:ipRateError}=await db.rpc("consume_guest_enquiry_rate_limit",{p_ip_hash:ipHash,p_bucket_start:bucketStart,p_limit:limit});
  if(ipRateError){console.error("guest portal rate limit failed",ipRateError.message);return reply({error:"Guest services are temporarily unavailable."},503,origin);}
  if(!ipAllowed)return reply({error:"Too many requests. Please wait before trying again."},429,origin);
  if(action!=="availability"&&action!=="ari_context"&&action!=="ari_admin_context"&&action!=="ari_log"){
   const phoneForLimit=canonicalPhone(String(body.phone||""));
   if(phoneForLimit.length>=7){
    const phoneHash=await hashIp(phoneForLimit,key+"|phone|"+action);
    const phoneLimit=action==="track_booking"?5:3;
    const {data:phoneAllowed,error:phoneRateError}=await db.rpc("consume_guest_enquiry_rate_limit",{p_ip_hash:phoneHash,p_bucket_start:bucketStart,p_limit:phoneLimit});
    if(phoneRateError){console.error("guest portal phone rate limit failed",phoneRateError.message);return reply({error:"Guest services are temporarily unavailable."},503,origin);}
    if(!phoneAllowed)return reply({error:"Too many attempts for these booking details. Please wait before trying again."},429,origin);
   }
  }
  if(action==="ari_context"){
   const now=new Date().toISOString();
   const [roomRows,eventRows]=await Promise.all([
    db.from("ari_room_operations").select("room_type,base_rate,physical_rooms,available_now").order("room_type"),
    db.from("events").select("name,venue,start_at,end_at,capacity,status").eq("status","published").gte("end_at",now).order("start_at").limit(8)
   ]);
   if(roomRows.error||eventRows.error)throw new Error("Hotel guest information is temporarily unavailable.");
   const inventory=(roomRows.data||[]);
   return reply({context:{
    updated_at:now,
    inventory_configured:inventory.reduce((sum,r)=>sum+Number(r.physical_rooms||0),0)>0,
    room_types:inventory.map(r=>({name:r.room_type,rate:Number(r.base_rate),physical_rooms:Number(r.physical_rooms),available_now:Number(r.available_now)})),
    upcoming_events:(eventRows.data||[]).map(e=>({name:e.name,venue:e.venue,start_at:e.start_at,end_at:e.end_at,capacity:e.capacity}))
   }},200,origin);
  }
  if(action==="ari_admin_context"){
   const authorization=req.headers.get("authorization")||"";
   const token=authorization.replace(/^Bearer\s+/i,"").trim();
   if(!token)return reply({error:"An active staff session is required."},401,origin);
   const {data:userResult,error:authError}=await db.auth.getUser(token);
   const user=userResult?.user;
   if(authError||!user)return reply({error:"Your staff session is invalid or expired."},401,origin);
   const {data:staff,error:staffError}=await db.from("staff_profiles").select("role,is_active").eq("id",user.id).maybeSingle();
   if(staffError||!staff?.is_active)return reply({error:"Active hotel staff access is required."},403,origin);
   const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
   const now=new Date().toISOString();
   const [timerRows,housekeepingRows,maintenanceRows,eventRows]=await Promise.all([
    db.from("ari_stay_timers").select("status,check_in,check_out,checkout_due_at,timer_state").limit(1000),
    db.from("housekeeping_tasks").select("status").neq("status","completed").limit(500),
    db.from("maintenance_tickets").select("status").neq("status","completed").limit(500),
    db.from("events").select("id,status").gte("end_at",now).limit(500)
   ]);
   if(timerRows.error||housekeepingRows.error||maintenanceRows.error||eventRows.error)throw new Error("Hotel operations context is temporarily unavailable.");
   const reservations=timerRows.data||[];
   const next24=Date.now()+24*60*60*1000;
   return reply({operations:{
    arrivals_today:reservations.filter(r=>r.check_in===today&&["pending","confirmed"].includes(r.status)).length,
    departures_today:reservations.filter(r=>r.check_out===today&&r.status==="checked_in").length,
    overdue_checkouts:reservations.filter(r=>r.timer_state==="overdue").length,
    checkouts_due_next_24h:reservations.filter(r=>r.status==="checked_in"&&new Date(r.checkout_due_at).getTime()>Date.now()&&new Date(r.checkout_due_at).getTime()<=next24).length,
    checkout_time:"12:00 Africa/Lagos",
    in_house:reservations.filter(r=>r.status==="checked_in").length,
    active_reservations:reservations.length,
    housekeeping_open:(housekeepingRows.data||[]).length,
    maintenance_open:(maintenanceRows.data||[]).length,
    upcoming_events:(eventRows.data||[]).length
   },staff_role:staff.role,updated_at:now},200,origin);
  }
  if(action==="ari_log"){
   const allowedEvents=new Set(["chat_question","booking_flow_started","availability_checked","handoff_requested","booking_request_submitted"]);
   const categories=new Set(["booking","availability","rates","facilities","dining","policy","events","payment","tracking","directions","reviews","other"]);
   const languages=new Set(["en","es","fr","ar","pt","de","yo","ha","ig"]);
   const eventType=String(body.event_type||"");
   if(!allowedEvents.has(eventType))return reply({error:"Unsupported Ari activity event."},400,origin);
   const category=String(body.category||"other");
   const language=String(body.language||"en");
   const question=String(body.question||"").replace(/\s+/g," ").trim().slice(0,500).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[email redacted]").replace(/\+?\d[\d\s().-]{7,}\d/g,"[phone redacted]");
   if(!categories.has(category)||!languages.has(language)||!["handled","handoff","started","completed","unavailable"].includes(outcome))return reply({error:"Invalid Ari activity metadata."},400,origin);
   const summaries:Record<string,string>={
    chat_question:"Ari received a guest question.",
    booking_flow_started:"A guest started a reservation flow with Ari.",
    availability_checked:"Ari checked live room inventory.",
    handoff_requested:"Ari routed a question to the hotel team.",
    booking_request_submitted:"Ari submitted a reservation request."
   };
   const {error:logError}=await db.from("ari_activity_logs").insert({
    event_type:eventType,entity_type:"ari_assist",entity_id:null,
    summary:summaries[eventType],
    details:{category,language,outcome,...(question?{question}: {})},
    source:"ari_assist"
   });
   if(logError)throw logError;
   return reply({ok:true},201,origin);
  }
  if(action==="availability"){
   const start=String(body.check_in||""),end=String(body.check_out||""),today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
   if(!validDate(start)||!validDate(end)||end<=start||start<today)return reply({error:"Choose valid future dates."},400,origin);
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
  if(action==="track_booking"||action==="submit_review"){
   const enteredRef=String(body.reference||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,""),ref=(enteredRef.startsWith("ARY")&&enteredRef.length>10?enteredRef.slice(3):enteredRef).slice(0,24),phone=canonicalPhone(String(body.phone||""));
   if(!ref||phone.length<7)return reply({error:"Enter the request or reservation reference and booking phone number."},400,origin);
   const {data:r,error}=await db.from("reservations").select("id,confirmation_code,check_in,check_out,status,adults,children,room_type:room_types(name),room:rooms(room_number,floor_label),guest:guests(first_name,phone)").eq("confirmation_code",ref).maybeSingle();
   if(error)throw error;
   if(r&&canonicalPhone(r.guest?.phone||"")===phone){
    if(action==="track_booking")return reply({booking:{reference:r.confirmation_code,check_in:r.check_in,check_out:r.check_out,status:r.status,room_type:r.room_type?.name||"Room to be confirmed",room_number:r.room?.room_number||null,room_floor:r.room?.floor_label||null,guest_count:Number(r.adults||0)+Number(r.children||0),is_request:false}},200,origin);
    if(r.status!=="checked_out")return reply({error:"A review can be submitted after the stay has been completed and checked out."},409,origin);
    const rating=Number(body.rating),review=String(body.text||body.review||"").trim().slice(0,1200);
    if(!Number.isInteger(rating)||rating<1||rating>5||review.length<12)return reply({error:"Choose a rating and write at least 12 characters."},400,origin);
    const {error:insertError}=await db.from("guest_reviews").insert({reservation_id:r.id,display_name:r.guest?.first_name||"Aryhills guest",rating,review,status:"pending"});
    if(insertError?.code==="23505")return reply({error:"A review has already been submitted for this reservation."},409,origin);
    if(insertError)throw insertError;
    return reply({ok:true},201,origin);
   }
   const {data:enquiry,error:enquiryError}=await db.from("guest_enquiries").select("reference_code,enquiry_type,phone,check_in,check_out,guest_count,room_type,venue,message,status,created_at").eq("reference_code",ref).maybeSingle();
   if(enquiryError)throw enquiryError;
   if(!enquiry||canonicalPhone(enquiry.phone||"")!==phone)return reply({error:"We couldn't verify those details. Check the reference and phone number."},404,origin);
   if(action==="track_booking"){
    if(enquiry.status==="converted"){
     const {data:converted,error:convertedError}=await db.from("reservations").select("id,confirmation_code,check_in,check_out,status,adults,children,room_type:room_types(name),room:rooms(room_number,floor_label)").eq("source","website_enquiry:"+enquiry.reference_code).maybeSingle();
     if(convertedError)throw convertedError;
     if(converted)return reply({booking:{reference:enquiry.reference_code,reservation_reference:converted.confirmation_code,payment_reference:converted.confirmation_code,check_in:converted.check_in,check_out:converted.check_out,status:converted.status,room_type:converted.room_type?.name||enquiry.room_type||"Room to be confirmed",room_number:converted.room?.room_number||null,room_floor:converted.room?.floor_label||null,guest_count:Number(converted.adults||0)+Number(converted.children||0),is_request:false,is_converted_request:true,created_at:enquiry.created_at}},200,origin);
    }
    const requestedRoomMatch=String(enquiry.message||"").match(/Requested physical room numbers:\s*([^\n]+)/i);const requestedRoom=requestedRoomMatch?.[1]?.trim();
    return reply({booking:{reference:enquiry.reference_code,check_in:enquiry.check_in,check_out:enquiry.check_out,status:"enquiry_"+enquiry.status,room_type:enquiry.room_type||enquiry.venue||"Details pending with the hotel",guest_count:enquiry.guest_count,requested_room_number:requestedRoom&&!/^(not assigned|not supplied)$/i.test(requestedRoom)?requestedRoom:null,is_request:true,created_at:enquiry.created_at,message:"This is a reservation request receipt, not a confirmed booking. The hotel team must confirm availability and assign the physical room."}},200,origin);
   }
   return reply({error:"This reference is an enquiry request, not a completed reservation. Reviews can be submitted only after a confirmed stay has been completed and checked out."},409,origin);
  }
  return reply({error:"Unknown guest service action."},400,origin);
 }catch(e){console.error("guest portal error",e);return reply({error:"We couldn't complete that request. Please try again or contact the hotel."},500,origin);}
});
