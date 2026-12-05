import { useMemo, useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Check, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const endpoint = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/guest-portal';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
const roomCatalog = [
  ['Standard Room',32750],['Classic Deluxe Room',37250],['Classic Executive Room',41500],
  ['Classic Private Suite',57500],['Luxury Executive',65000],['Luxury Royal Executive',70000],
  ['Luxury Apartment',90000],['Luxury Private Suite',120000],['Luxury Ambassadorial Suite',130000],
  ['Exclusive Deluxe Room',55000],['Tower Studio Apartment',43500],
  ['Tower Two-Bedroom · Mini Lounge',90000],['Tower Two-Bedroom · Living Room',110000]
];
const knowledge = [
  {keys:['check in','check-in','arrival time','check out','check-out','departure time'],a:'Check-in begins at 1:00 PM and check-out is by 12:00 PM. Early check-in is subject to availability.'},
  {keys:['breakfast','morning meal'],a:'Complimentary breakfast for one guest is included with most rooms. Breakfast is served from 7:00 AM to 10:30 AM; exact inclusions are confirmed with your reservation.'},
  {keys:['cancel','cancellation','change booking','modify booking','amendment'],a:'Please contact the hotel to cancel or change a reservation. Amendments and reconfirmations should be completed at least one week before arrival.'},
  {keys:['pay','payment','transfer','pos','cash','account number','online payment'],a:'Aryhills does not collect payment online. Payment may be made by bank transfer, POS or cash, at the hotel or as arranged directly with staff. The reservations team provides verified transfer instructions when applicable. Never send money to account details from an unverified message.'},
  {keys:['pool','swimming'],a:'The swimming pool is available to guests from 7:00 AM to 7:00 PM.'},
  {keys:['restaurant','food','dining','menu','eat'],a:'The restaurant serves Nigerian and continental dishes. Room service is available on request. I do not have a verified current menu or dish prices, so the hotel team will confirm those.'},
  {keys:['wifi','wi-fi','internet'],a:'Yes. Aryhills lists Wi-Fi throughout the property.'},
  {keys:['parking','car park','vehicle'],a:'Yes, parking is available. The hotel team can confirm current arrangements.'},
  {keys:['room service','deliver to room'],a:'Room service is available on request. The published room service charge is ₦1,000, in addition to the food order.'},
  {keys:['smoking','smoke'],a:'All guest rooms are non-smoking. Smoking in a guestroom attracts a ₦25,000 cleaning penalty.'},
  {keys:['outside food','outside drink','corkage','bring drinks'],a:'Outside food or drinks brought into the hotel without prior permission may attract a 15% corkage charge.'},
  {keys:['housekeeping','cleaning','clean my room'],a:'Daily housekeeping is listed among Aryhills’ guest services.'},
  {keys:['where','address','location','directions','get there'],a:'Aryhills Hotel & Towers is on Kajola Street, Ilesa, Osun State, Nigeria.'},
  {keys:['facilities','amenities','what do you have','what is available'],a:'Aryhills lists a swimming pool, gardens, restaurant, lounge and bar, Wi-Fi, climate-controlled rooms, daily housekeeping and a boardroom with projector, intercom and Wi-Fi.'},
  {keys:['event','wedding','meeting','conference','boardroom','hall'],a:'Yes. The hotel lists a garden, poolside event space, a 100-guest event hall, restaurant event space and a 20-seat boardroom. I can pass your event date, guest count and event type to the team.'},
  {keys:['key card','lost key','room key'],a:'The published replacement fee for a lost key card is ₦10,000.'}
];
const clean = value => String(value || '').toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9₦\s-]/g,' ').replace(/\s+/g,' ').trim();
const parseCount = text => {
  const words={one:1,a:1,an:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  const match=text.match(/\b(\d{1,2}|one|a|an|two|three|four|five|six|seven|eight|nine|ten)\b/);
  return match ? (Number(match[1]) || words[match[1]]) : null;
};
const formatDate = value => value ? new Intl.DateTimeFormat('en-NG',{day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Lagos'}).format(new Date(value+'T12:00:00')) : '';
const nightsBetween = (start,end) => start&&end&&end>start ? Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000) : 0;

export default function BookingConcierge({onBook,onEnquire,money}){
 const [open,setOpen]=useState(false),[step,setStep]=useState('welcome');
 const [checkIn,setCheckIn]=useState(''),[checkOut,setCheckOut]=useState('');
 const [guests,setGuests]=useState('2'),[roomCount,setRoomCount]=useState('1'),[room,setRoom]=useState('');
 const [availability,setAvailability]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [draft,setDraft]=useState(''),[unanswered,setUnanswered]=useState('');
 const [contactName,setContactName]=useState(''),[contactPhone,setContactPhone]=useState(''),[contactEmail,setContactEmail]=useState(''),[submitting,setSubmitting]=useState(false);
 const [messages,setMessages]=useState([{from:'assistant',text:'Hello, I’m Ari Assist, Aryhills’ digital booking assistant. Tell me what you need in your own words. I can guide your reservation, check the live inventory and answer questions about the hotel.'}]);
 const scrollRef=useRef(null);
 const selected=useMemo(()=>roomCatalog.find(r=>r[0]===room),[room]);
 const fmt=n=>money?money(n):'₦'+Number(n).toLocaleString('en-NG');
 const add=(text,from='assistant')=>setMessages(v=>[...v,{from,text}]);
 useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=scrollRef.current.scrollHeight;},[messages,step,error]);
 const resetBooking=()=>{setStep('dates');setCheckIn('');setCheckOut('');setGuests('2');setRoomCount('1');setRoom('');setAvailability(null);setError('');add('Let’s arrange your stay. How many rooms do you need, and what are your arrival and departure dates? You can tell me in one message, or enter the dates below.');};
 const showRates=()=>{add('Here are the published indicative rates per room, per night:\n'+roomCatalog.map(([name,rate])=>name+': '+fmt(rate)).join('\n')+'\nRates are subject to confirmation by the hotel.');};
 const check=async()=>{
   setError('');
   if(!checkIn||!checkOut||checkIn<today()||checkOut<=checkIn){setError('Choose a valid arrival date and a departure date after it.');return;}
   if(Number(roomCount)<1||Number(roomCount)>5){setError('I can currently prepare a request for 1 to 5 rooms.');return;}
   setBusy(true);add('I’m checking the live room inventory for '+formatDate(checkIn)+' to '+formatDate(checkOut)+'.');
   try{
     const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_ANON_KEY},body:JSON.stringify({action:'availability',check_in:checkIn,check_out:checkOut})});
     const data=await response.json();if(!response.ok)throw new Error(data.error||'Availability could not be checked.');
     setAvailability(data);setStep('rooms');
     if(data.inventory_configured){
       const available=(data.room_types||[]).filter(item=>Number(item.available_rooms)>0);
       add(available.length ? 'Here are the room categories with inventory showing as available. I’ll only show the categories returned by the live inventory check. Choose your preferred category.' : 'The live inventory does not show an available room category for those dates. I can help you try different dates or send an enquiry to reservations.');
     }else add('The hotel’s live room inventory has not been configured yet. I can prepare a request, but I cannot confirm availability or assign a room number. The reservations team will need to verify it.');
   }catch(e){setError(e.message||'I could not check availability just now.');}
   finally{setBusy(false);}
 };
 const proceed=()=>{
   setError('');
   if(!room){setError('Choose a room preference before continuing.');return;}
   const live=(availability?.room_types||[]).find(item=>item.name===room);
   if(availability?.inventory_configured&&(!live||Number(live.available_rooms)<Number(roomCount))){setError('The live inventory does not show enough rooms in that category. Choose another category or try different dates.');return;}
   add('Good choice. I have your dates, guest count and room preference. Please share the contact details for the reservation request.');
   setStep('contact');
 };
 const submitBooking=async()=>{
   setError('');
   if(!contactName.trim()||!contactPhone.trim()){setError('Please enter your name and phone number so the hotel can contact you.');return;}
   setSubmitting(true);
   const detail=['RESERVATION REQUEST VIA ARI ASSIST','Arrival: '+checkIn,'Departure: '+checkOut,'Nights: '+nightsBetween(checkIn,checkOut),'Rooms requested: '+roomCount,'Guests: '+guests,'Room preference: '+room,'Inventory check: '+(availability?.inventory_configured?'Live inventory checked; subject to final hotel confirmation':'Inventory not configured; manual confirmation required')].join('\\n');
   try{
     await onBook?.({checkIn,checkOut,roomType:room,guests:Number(guests),roomCount:Number(roomCount),message:detail,contactName:contactName.trim(),contactPhone:contactPhone.trim(),contactEmail:contactEmail.trim()});
     setStep('sent');add('Your reservation request has been sent to Aryhills. The hotel team will contact you to confirm availability, final rates and payment instructions. Your room is not reserved until the hotel confirms it.');
   }catch(e){setError(e.message||'I could not send your request. Please check your details and try again.');}
   finally{setSubmitting(false);}
 };
 const answer=(raw)=>{
   const q=raw.trim();if(!q)return;
   add(q,'guest');setDraft('');setUnanswered('');
   const n=clean(q);
   if(/\b(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(n)){add('Welcome. I’m Ari Assist. Are you planning a stay, checking room rates, or looking for hotel information?');return;}
   if(/\b(book|booking|reserve|reservation|stay with you|need a room|want a room)\b/.test(n)){const count=parseCount(n);resetBooking();if(count&&count<=5){setRoomCount(String(count));}if(count&&count<=5)add('I’ve noted '+count+' room'+(count===1?'':'s')+'.');return;}
   if(/\b(price|prices|rate|rates|cost|how much)\b/.test(n)){showRates();return;}
   if(/\b(availability|available room|vacant room|free room)\b/.test(n)){resetBooking();return;}
   const info=knowledge.find(item=>item.keys.some(key=>n.includes(key)));
   if(info){add(info.a);return;}
   if(/\b(room|suite|apartment)\b/.test(n)){add('Aryhills offers Classic rooms, Luxury rooms and suites, an Exclusive room category, and Tower apartments. Published indicative rates range from ₦32,750 to ₦130,000 per night. I can check dates against the live inventory if you would like to book.');return;}
   if(/\b(thank|thanks)\b/.test(n)){add('You’re welcome. I’m here whenever you need help with your stay.');return;}
   setUnanswered(q);add('I don’t have a verified answer for that yet. I can answer questions about rooms, rates, check-in, payment, breakfast, facilities, dining, pool hours, events and hotel policies. I can also pass your question to the reservations team.');
 };
 const handleSubmit=e=>{e.preventDefault();answer(draft);};
 return <>
  <button className="concierge-launcher" onClick={()=>setOpen(true)} aria-label="Open Ari Assist"><span className="concierge-launcher-icon"><MessageCircle size={20}/><i/></span><span><b>Chat with Ari Assist</b><small>Bookings & guest assistance</small></span><ArrowRight size={17}/></button>
  <AnimatePresence>{open&&<motion.aside className="concierge-panel" role="dialog" aria-modal="true" aria-label="Ari Assist booking assistant" initial={{opacity:0,y:22,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:18}} transition={{duration:.25}}>
   <header className="concierge-head"><div className="concierge-avatar"><Sparkles size={18}/></div><div><b>Ari Assist</b><small><i/> Aryhills digital booking assistant</small></div><button onClick={()=>setOpen(false)} aria-label="Close Ari Assist"><X size={19}/></button></header>
   <div className="concierge-messages" ref={scrollRef} aria-live="polite">
    {messages.map((m,i)=><div key={i} className={'concierge-message '+m.from}>{m.from==='assistant'&&<span className="concierge-mini-avatar">A</span>}<p>{m.text}</p></div>)}
    {step==='welcome'&&<div className="concierge-quick-actions">
      <button onClick={resetBooking}><CalendarDays size={15}/> Book a stay <ArrowRight size={14}/></button>
      <button onClick={showRates}>Room rates</button>
      <button onClick={()=>answer('How can I pay?')}>Payment</button>
      <button onClick={()=>answer('What are your check-in and check-out times?')}>Check-in & check-out</button>
      <button onClick={()=>answer('What facilities are available?')}>Facilities</button>
      <button onClick={()=>answer('Tell me about hotel policies.')}>Hotel policies</button>
    </div>}
    {step==='dates'&&<div className="concierge-form-card">
      <label>Number of rooms<select value={roomCount} onChange={e=>setRoomCount(e.target.value)}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} {n===1?'room':'rooms'}</option>)}</select></label>
      <label>Arrival date<input type="date" min={today()} value={checkIn} onChange={e=>setCheckIn(e.target.value)}/></label>
      <label>Departure date<input type="date" min={checkIn||today()} value={checkOut} onChange={e=>setCheckOut(e.target.value)}/></label>
      <label>Number of guests<select value={guests} onChange={e=>setGuests(e.target.value)}>{Array.from({length:12},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} {n===1?'guest':'guests'}</option>)}</select></label>
      <button disabled={busy} onClick={check}>{busy?'Checking live inventory…':'Check availability'} <ArrowRight size={15}/></button>
    </div>}
    {step==='rooms'&&<div className="concierge-form-card">
      <div className="concierge-rate"><b>{formatDate(checkIn)} – {formatDate(checkOut)} · {nightsBetween(checkIn,checkOut)} night(s)</b><small>{roomCount} room(s) · {guests} guest(s)</small></div>
      {availability?.inventory_configured&&<label>Available room category<select value={room} onChange={e=>setRoom(e.target.value)}><option value="">Choose an available category</option>{(availability.room_types||[]).filter(item=>Number(item.available_rooms)>=Number(roomCount)).map(item=><option key={item.id} value={item.name}>{item.name} · {item.available_rooms} available</option>)}</select></label>}
      {!availability?.inventory_configured&&<label>Room preference<select value={room} onChange={e=>setRoom(e.target.value)}><option value="">Choose a preference</option><option>Any available room</option>{roomCatalog.map(([name])=><option key={name}>{name}</option>)}</select></label>}
      {selected&&<div className="concierge-rate"><b>{selected[0]}</b><strong>{fmt(selected[1])}<small> / room / night · indicative</small></strong></div>}
      {availability?.inventory_configured&&!(availability.room_types||[]).some(item=>Number(item.available_rooms)>=Number(roomCount))&&<p className="concierge-error">No category currently shows enough available rooms for this request. Try different dates or contact reservations.</p>}
      <button onClick={proceed}>Continue with this selection <ArrowRight size={15}/></button>
      <button type="button" className="concierge-secondary" onClick={()=>{setStep('dates');add('No problem. Let’s change the dates or number of rooms.');}}>Change dates or room count</button>
    </div>}
    {step==='contact'&&<div className="concierge-form-card">
      <div className="concierge-rate"><b>Reservation request summary</b><small>{roomCount} room(s) · {guests} guest(s) · {nightsBetween(checkIn,checkOut)} night(s)</small><small>{formatDate(checkIn)} to {formatDate(checkOut)} · {room}</small></div>
      <label>Full name<input type="text" autoComplete="name" value={contactName} onChange={e=>setContactName(e.target.value)} placeholder="Name for the reservation"/></label>
      <label>Phone number<input type="tel" autoComplete="tel" value={contactPhone} onChange={e=>setContactPhone(e.target.value)} placeholder="Phone number"/></label>
      <label>Email address (optional)<input type="email" autoComplete="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} placeholder="Email address"/></label>
      <button disabled={submitting} onClick={submitBooking}>{submitting?'Sending request…':'Send reservation request'} <ArrowRight size={15}/></button>
      <button type="button" className="concierge-secondary" onClick={()=>setStep('rooms')}>Back to room selection</button>
    </div>}
    {step==='sent'&&<div className="concierge-complete"><Check size={20}/><b>Details prepared.</b><span>Complete the contact step to send your request. Aryhills will confirm availability, final rates and payment instructions. No room is reserved until the hotel confirms.</span><button onClick={()=>{setStep('welcome');add('What else can I help with?');}}>Ask another question</button></div>}
    {unanswered&&<button className="concierge-handoff" onClick={()=>{onEnquire?.({subject:'Question from Ari Assist',kind:'general',message:'Guest question: '+unanswered});setUnanswered('');setOpen(false);}}>Send question to reservations <ArrowRight size={14}/></button>}
    {error&&<p className="concierge-error" role="alert">{error}</p>}
   </div>
   <form className="concierge-compose" onSubmit={handleSubmit}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ask Ari Assist anything…" aria-label="Message Ari Assist"/><button type="submit" aria-label="Send message" disabled={!draft.trim()}><Send size={16}/></button></form>
   <footer className="concierge-foot"><span>ARYHILLS HOTEL & TOWERS</span><small>Live inventory is checked where configured.</small></footer>
  </motion.aside>}</AnimatePresence>
 </>;
}
