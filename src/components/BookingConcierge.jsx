import { useMemo, useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Check, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const endpoint = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/guest-portal';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
const rooms = [
  ['Standard Room',32750],['Classic Deluxe Room',37250],['Classic Executive Room',41500],
  ['Classic Private Suite',57500],['Luxury Executive',65000],['Luxury Royal Executive',70000],
  ['Luxury Apartment',90000],['Luxury Private Suite',120000],['Luxury Ambassadorial Suite',130000],
  ['Exclusive Deluxe Room',55000],['Tower Studio Apartment',43500],
  ['Tower Two-Bedroom · Mini Lounge',90000],['Tower Two-Bedroom · Living Room',110000]
];
const answers = [
  {keys:['check in','check-in','arrival time','check out','check-out','departure time'],q:'What are your check-in and check-out times?',a:'Check-in begins at 1:00 PM and check-out is by 12:00 PM. Early check-in is subject to availability.'},
  {keys:['breakfast','morning meal'],q:'Is breakfast included?',a:'Complimentary breakfast for one guest is included with most rooms. Specific inclusions are confirmed with your booking. Breakfast is served from 7:00 AM to 10:30 AM.'},
  {keys:['cancel','cancellation','change booking','modify booking','amendment'],q:'What is your cancellation or amendment policy?',a:'Please contact the hotel to cancel or make changes. Booking amendments and reconfirmations should be completed at least one week before the reservation date.'},
  {keys:['pay','payment','transfer','pos','cash','account number','online payment'],q:'How can I pay?',a:'Aryhills does not collect payment online. Payment may be made by bank transfer, POS or cash, at the hotel or as arranged directly with staff. The reservations team will provide verified transfer instructions when applicable. Please do not send money to account details from an unverified message.'},
  {keys:['pool','swimming'],q:'What are the swimming pool hours?',a:'The swimming pool is available to guests from 7:00 AM to 7:00 PM.'},
  {keys:['restaurant','food','dining','menu','eat'],q:'Tell me about dining at Aryhills.',a:'The restaurant serves Nigerian and continental dishes, with breakfast every morning and room service on request. The current dish list and prices are not published in the information available to me, so the hotel team will confirm today’s menu.'},
  {keys:['wifi','wi-fi','internet','work online'],q:'Is Wi-Fi available?',a:'Yes. Aryhills lists fast Wi-Fi throughout the property.'},
  {keys:['parking','car park','vehicle'],q:'Is parking available?',a:'Yes, parking is available. Please contact the hotel team to confirm current arrangements.'},
  {keys:['room service','deliver to room'],q:'Can I order room service?',a:'Room service is available on request. The published room service charge is ₦1,000, in addition to the food order.'},
  {keys:['smoking','smoke'],q:'What is the smoking policy?',a:'All guest rooms are non-smoking. Smoking in a guestroom attracts a ₦25,000 cleaning penalty.'},
  {keys:['outside food','outside drink','corkage','bring drinks'],q:'Can I bring outside food or drinks?',a:'Outside food or drinks brought into the hotel without prior permission may attract a 15% corkage charge.'},
  {keys:['housekeeping','cleaning','clean my room'],q:'Is housekeeping available?',a:'Daily housekeeping is listed among Aryhills’ guest services.'},
  {keys:['where','address','location','directions','get there'],q:'Where is Aryhills located?',a:'Aryhills Hotel & Towers is on Kajola Street, Ilesa, Osun State, Nigeria. Please contact the hotel for directions.'},
  {keys:['facilities','amenities','what do you have','what is available'],q:'What facilities are available?',a:'Aryhills lists a swimming pool, gardens, restaurant, lounge and bar, fast Wi-Fi, climate-controlled rooms, daily housekeeping and a boardroom. The boardroom has a projector, intercom and Wi-Fi.'},
  {keys:['event','wedding','meeting','conference','boardroom','hall'],q:'Can I book an event or meeting space?',a:'Yes. The hotel lists a garden, poolside event space, a 100-guest event hall, restaurant event space and a 20-seat boardroom. Send your preferred date, guest count and event type and the team can confirm arrangements.'},
  {keys:['key card','lost key','room key'],q:'What happens if I lose my room key?',a:'The published replacement fee for a lost key card is ₦10,000.'}
];
export default function BookingConcierge({onBook,onEnquire,money}){
 const [open,setOpen]=useState(false),[step,setStep]=useState('welcome'),[checkIn,setCheckIn]=useState(''),[checkOut,setCheckOut]=useState(''),[guests,setGuests]=useState('2'),[room,setRoom]=useState(''),[availability,setAvailability]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[draft,setDraft]=useState(''),[unanswered,setUnanswered]=useState('');
 const scrollRef=useRef(null);
 const [messages,setMessages]=useState([{from:'assistant',text:'Welcome to Aryhills. I’m here to make planning your stay easier. Ask me anything, or let me guide you through a reservation.'}]);
 const add=(text,from='assistant')=>setMessages(v=>[...v,{from,text}]);
 useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=scrollRef.current.scrollHeight;},[messages,step,error]);
 const selected=useMemo(()=>rooms.find(r=>r[0]===room),[room]);
 const fmt=n=>money?money(n):'₦'+Number(n).toLocaleString('en-NG');
 const begin=()=>{setStep('dates');setError('');add('Absolutely. First, what dates would you like to stay? Choose your arrival and departure below.');};
 const quick=(q,a)=>{add(q,'guest');add(a);};
 const answerQuestion=(raw)=>{
   const q=raw.trim();if(!q)return;
   add(q,'guest');setDraft('');setUnanswered('');
   const normalized=q.toLowerCase();
   if(/\b(book|booking|reserve|reservation|availability|available room|stay with you)\b/.test(normalized)){begin();return;}
   if(/\b(price|prices|rate|rates|cost|how much)\b/.test(normalized)){
     const list=rooms.map(([name,rate])=>name+': '+fmt(rate)+' per night').join('\n');
     add('Here are the published indicative room rates:\n'+list+'\nRates are subject to change and will be confirmed by the hotel. Would you like me to check dates?');
     return;
   }
   const match=answers.find(item=>item.keys.some(key=>normalized.includes(key)));
   if(match){add(match.a);return;}
   if(/\b(room|suite|apartment)\b/.test(normalized)){add('Aryhills offers Classic rooms, Luxury rooms and suites, an Exclusive room category, and Tower apartments. Published indicative rates range from ₦32,750 to ₦130,000 per night. Tell me your dates and I can help you start a reservation request.');return;}
   setUnanswered(q);add('I don’t have a verified answer to that yet. I can help with room rates, booking dates, payment, breakfast, check-in, facilities, dining, pool hours, events and hotel policies. You can also send this question directly to the reservations team.');
 };
 const check=async()=>{
   setError('');
   if(!checkIn||!checkOut||checkIn<today()||checkOut<=checkIn){setError('Choose a valid arrival date and a departure date after it.');return;}
   setBusy(true);add('I’m checking the room inventory for those dates…');
   try{
     const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_ANON_KEY},body:JSON.stringify({action:'availability',check_in:checkIn,check_out:checkOut})});
     const data=await response.json();if(!response.ok)throw new Error(data.error||'Availability could not be checked.');
     setAvailability(data);setStep('rooms');
     add(data.inventory_configured?'I have the current availability response. Choose a room preference below.':'Live room inventory has not been configured yet. I can still prepare a reservation request for the team to confirm.');
   }catch(e){setError(e.message||'I could not check availability just now.');}
   finally{setBusy(false);}
 };
 const proceed=()=>{
   if(!room){setError('Choose a room preference or Any available room.');return;}
   const live=availability?.room_types?.find(r=>r.name===room);
   if(availability?.inventory_configured&&live&&Number(live.available_rooms)<1){setError('That room type is unavailable for these dates. Choose another.');return;}
   const message='BOOKING ASSISTANT REQUEST\nGuests: '+guests+'\nRoom preference: '+room+'\nDates: '+checkIn+' to '+checkOut;
   add('I’ll pass these details to reservations. You’ll add your contact details in the next step.');
   onBook({checkIn,checkOut,roomType:room==='Any available room'?'':room,guests:Number(guests),message});
   setStep('sent');setOpen(false);
 };
 return <>
  <button className="concierge-launcher" onClick={()=>setOpen(true)} aria-label="Open Aryhills booking concierge"><span className="concierge-launcher-icon"><MessageCircle size={20}/><i/></span><span><b>Need help booking?</b><small>Chat with Aryhills concierge</small></span><ArrowRight size={17}/></button>
  <AnimatePresence>{open&&<motion.aside className="concierge-panel" role="dialog" aria-modal="true" aria-label="Aryhills booking concierge" initial={{opacity:0,y:22,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:18}} transition={{duration:.25}}>
   <header className="concierge-head"><div className="concierge-avatar"><Sparkles size={18}/></div><div><b>Aryhills Concierge</b><small><i/> Booking assistance · Ilesa, Nigeria</small></div><button onClick={()=>setOpen(false)} aria-label="Close concierge"><X size={19}/></button></header>
   <div className="concierge-messages" ref={scrollRef} aria-live="polite">
    {messages.map((m,i)=><div key={i} className={'concierge-message '+m.from}>{m.from==='assistant'&&<span className="concierge-mini-avatar">A</span>}<p>{m.text}</p></div>)}
    {step==='welcome'&&<div className="concierge-quick-actions">
      <button onClick={begin}><CalendarDays size={15}/> Book a stay <ArrowRight size={14}/></button>
      <button onClick={()=>quick('Show me room rates.','Published indicative rates run from ₦32,750 per night for a Standard Room to ₦130,000 for the Luxury Ambassadorial Suite. Ask me for the full room-by-room rate list. Rates are confirmed with the hotel.')}>Room rates</button>
      <button onClick={()=>quick('How can I pay?','Aryhills does not collect payment online. Payment may be made by bank transfer, POS or cash, at the hotel or as arranged directly with staff.')}>Payment</button>
      <button onClick={()=>quick('What are your check-in times?','Check-in begins at 1:00 PM and check-out is by 12:00 PM. Early check-in is subject to availability.')}>Check-in & check-out</button>
      <button onClick={()=>quick('What facilities do you have?','Aryhills lists a swimming pool, gardens, restaurant, lounge and bar, fast Wi-Fi, climate-controlled rooms, daily housekeeping and a boardroom.')}>Facilities</button>
      <button onClick={()=>quick('Tell me about hotel policies.','Breakfast is served 7:00 AM–10:30 AM; the pool is open 7:00 AM–7:00 PM. All rooms are non-smoking. Amendments and reconfirmations should be completed at least one week before the reservation date. Ask me about any specific policy.')}>Hotel policies</button>
    </div>}
    {step==='dates'&&<div className="concierge-form-card"><label>Arrival<input type="date" min={today()} value={checkIn} onChange={e=>setCheckIn(e.target.value)}/></label><label>Departure<input type="date" min={checkIn||today()} value={checkOut} onChange={e=>setCheckOut(e.target.value)}/></label><button disabled={busy} onClick={check}>{busy?'Checking…':'Check these dates'} <ArrowRight size={15}/></button></div>}
    {step==='rooms'&&<div className="concierge-form-card"><label>Guests<select value={guests} onChange={e=>setGuests(e.target.value)}>{[1,2,3,4,5,6,8,10,12].map(n=><option key={n} value={n}>{n} {n===1?'guest':'guests'}</option>)}</select></label><label>Room preference<select value={room} onChange={e=>setRoom(e.target.value)}><option value="">Choose a room</option><option>Any available room</option>{rooms.map(r=><option key={r[0]}>{r[0]}</option>)}</select></label>{selected&&<div className="concierge-rate"><b>{selected[0]}</b><strong>{fmt(selected[1])}<small> / night</small></strong></div>}{availability?.inventory_configured&&<div className="concierge-live-availability">{availability.room_types?.map(r=><div key={r.id}><span>{r.name}</span><b>{r.available_rooms} available</b></div>)}</div>}<button onClick={proceed}>Continue to reservation request <ArrowRight size={15}/></button></div>}
    {step==='sent'&&<div className="concierge-complete"><Check size={20}/><b>Your request is ready.</b><span>Complete your name and contact details in the reservation form. The hotel will confirm availability, final rates and payment instructions.</span><button onClick={()=>{setStep('welcome');add('What else can I help with?');}}>Ask another question</button></div>}
    {unanswered&&<button className="concierge-handoff" onClick={()=>{onEnquire?.({subject:'Question from Aryhills Concierge',kind:'general',message:'Guest question: '+unanswered});setUnanswered('');setOpen(false);}}>Send question to reservations <ArrowRight size={14}/></button>}{error&&<p className="concierge-error" role="alert">{error}</p>}
   </div>
   <form className="concierge-compose" onSubmit={e=>{e.preventDefault();answerQuestion(draft);}}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ask about rooms, policies, facilities…" aria-label="Ask Aryhills Concierge a question"/><button type="submit" aria-label="Send message" disabled={!draft.trim()}><Send size={16}/></button></form>
   <footer className="concierge-foot"><span>ARYHILLS HOTEL & TOWERS</span><small>Reservations are confirmed by the hotel team.</small></footer>
  </motion.aside>}</AnimatePresence>
 </>;
}
