import {useCallback,useEffect,useState} from 'react';
import {Activity,RefreshCw,Sparkles} from 'lucide-react';
import {getSession,selectRows} from '../lib/supabase.js';

const labels={
 'reservation.created':'Reservation created',
 'reservation.status_changed':'Reservation status changed',
 'reservation.room_changed':'Room assignment changed',
 'reservation.payment_status_changed':'Payment status changed',
 'room.created':'Room added',
 'room.status_changed':'Room status changed',
 'housekeeping.created':'Housekeeping task created',
 'housekeeping.status_changed':'Housekeeping updated',
 'maintenance.created':'Maintenance ticket created',
 'maintenance.status_changed':'Maintenance updated',
 'payment.recorded':'Payment recorded',
 'payment.initiated':'Payment initiated',
 'payment.succeeded':'Payment verified',
 'payment.failed':'Payment not completed',
 'payment.refunded':'Payment refunded',
 'receipt.issued':'Receipt issued',
 'payment.status_changed':'Payment status changed',
 'guest_enquiry.created':'Guest enquiry received',
 'event.created':'Event added',
 'event.status_changed':'Event updated',
 'chat_question':'Guest asked Ari a question',
 'booking_flow_started':'Ari booking flow started',
 'availability_checked':'Ari checked room availability',
 'handoff_requested':'Ari requested staff follow-up',
 'booking_request_submitted':'Ari submitted a booking request'
};
const when=value=>new Intl.DateTimeFormat('en-NG',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Lagos'}).format(new Date(value));
export default function AriActivityPanel(){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[updated,setUpdated]=useState(null),[operations,setOperations]=useState(null);
 const load=useCallback(async()=>{
  setError('');
  try{const session=await getSession();if(!session)throw new Error('Your staff session has expired. Sign in again.');const [data,contextResponse]=await Promise.all([selectRows('ari_activity_logs',{select:'id,event_type,entity_type,entity_id,summary,details,source,created_at',order:'created_at.desc',limit:'150'},session.access_token),fetch(import.meta.env.VITE_SUPABASE_URL+'/functions/v1/guest-portal',{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_ANON_KEY,Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'ari_admin_context'})}).catch(()=>null)]);setRows(data);if(contextResponse?.ok){const payload=await contextResponse.json();setOperations(payload.operations||null);}setUpdated(new Date());}
  catch(e){setError(e.message||'Could not load Ari activity.');}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{load();const timer=window.setInterval(load,30000);return()=>window.clearInterval(timer);},[load]);
 const meta=row=>{
  const d=row.details||{};
  return [d.reference&&'Ref '+d.reference,d.booking_reference&&'Booking '+d.booking_reference,d.receipt_number&&'Receipt '+d.receipt_number,d.gateway_reference&&'Gateway '+d.gateway_reference,d.amount!=null&&'₦'+Number(d.amount).toLocaleString('en-NG'),d.room_number&&'Room '+d.room_number,d.status&&String(d.status).replaceAll('_',' '),d.category&&String(d.category).replaceAll('_',' '),d.outcome&&String(d.outcome).replaceAll('_',' '),d.check_in&&d.check_out&&d.check_in+' → '+d.check_out,d.question&&'Question: '+d.question].filter(Boolean).join(' · ');
 };
 return <section className="panel-card full-panel ari-activity-panel">
  <div className="panel-head"><div><h2><Sparkles size={17}/> Ari activity</h2><p>Live operational changes and privacy-minimised concierge events from the hotel database.</p></div><button className="outline-action" type="button" onClick={load} disabled={loading}><RefreshCw size={14}/>{loading?'Refreshing…':'Refresh feed'}</button></div>
  <div className="ari-activity-status"><span><i/> Connected to hotel operations</span><small>{updated?'Updated '+when(updated.toISOString()):'Waiting for first sync'} · Auto-refresh every 30 seconds</small></div>
  {operations&&<div className="ari-ops-grid">
   <div><b>{operations.arrivals_today}</b><small>Arrivals today</small></div>
   <div><b>{operations.departures_today}</b><small>Departures today</small></div>
   <div><b>{operations.checkouts_due_next_24h}</b><small>Checkouts due in 24h</small></div>
   <div className={operations.overdue_checkouts?'is-alert':''}><b>{operations.overdue_checkouts}</b><small>Overdue checkouts</small></div>
   <div><b>{operations.housekeeping_open}</b><small>Open housekeeping</small></div>
   <div><b>{operations.maintenance_open}</b><small>Open maintenance</small></div>
  </div>}
  {error&&<p className="workorder-error" role="alert">{error}</p>}
  <div className="ari-activity-list">{rows.map(row=><article className="ari-activity-item" key={row.id}><span className="ari-activity-icon"><Activity size={15}/></span><div className="ari-activity-copy"><b>{labels[row.event_type]||row.event_type.replaceAll('.',' ').replaceAll('_',' ')}</b><p>{row.summary}</p>{meta(row)&&<small>{meta(row)}</small>}</div><time>{when(row.created_at)}</time></article>)}
  {!loading&&!error&&rows.length===0&&<div className="empty-state">No Ari or hotel activity has been recorded yet. New reservations, room changes, housekeeping updates and Ari conversations will appear here.</div>}</div>
  <div className="table-footer">Guest questions are logged for staff review with obvious email addresses and phone numbers redacted. Full chat transcripts, payment credentials and private guest notes are not stored. <span>{rows.length} recent events</span></div>
 </section>;
}
