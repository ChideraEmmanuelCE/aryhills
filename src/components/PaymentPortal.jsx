import {useCallback,useEffect,useState} from "react";
import {ArrowUpRight,CheckCircle2,Download,LockKeyhole,RefreshCw,ShieldCheck} from "lucide-react";
import "../payments.css";
const base=(import.meta.env.VITE_SUPABASE_URL||"").replace(/\/+$/,""),key=import.meta.env.VITE_SUPABASE_ANON_KEY||"";
const endpoint=base?base+"/functions/v1/payment-service":"";
const naira=n=>"₦"+new Intl.NumberFormat("en-NG",{maximumFractionDigits:2}).format(Number(n||0));
async function call(action,payload={}){if(!endpoint||!key)throw new Error("Secure payment services are not configured on this preview yet.");const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:key},body:JSON.stringify({action,...payload})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"We could not complete that request. Please try again.");return j;}
const label=s=>({fully_paid:"Fully paid",deposit_paid:"Deposit paid",pending:"Awaiting payment",failed:"Payment not completed",refunded:"Refunded"}[s]||s);
let paystackLoader;
function openPaystackPopup(accessCode){
 if(!paystackLoader) paystackLoader=new Promise((resolve,reject)=>{
  const existing=document.querySelector('script[data-aryhills-paystack]');
  if(existing){if(window.PaystackPop)return resolve();existing.addEventListener('load',()=>resolve(),{once:true});existing.addEventListener('error',()=>reject(new Error('Secure card checkout could not load.')),{once:true});return;}
  const script=document.createElement('script');script.src='https://js.paystack.co/v2/inline.js';script.async=true;script.dataset.aryhillsPaystack='true';script.onload=()=>resolve();script.onerror=()=>{paystackLoader=null;reject(new Error('Secure card checkout could not load.'));};document.head.appendChild(script);
 });
 return paystackLoader.then(()=>{if(!window.PaystackPop)throw new Error('Secure card checkout is unavailable in this browser.');new window.PaystackPop().resumeTransaction(accessCode);});
}
export default function PaymentPortal({reference,phone,isRequest=false}){
 const [data,setData]=useState(null),[method,setMethod]=useState("card"),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[payError,setPayError]=useState("");
 const load=useCallback(async()=>{setError("");try{const result=await call("guest_payment_status",{booking_reference:reference,phone});setData(result);if(new URLSearchParams(window.location.search).has("payment"))setNotice("Thank you. We are checking the gateway confirmation securely. Your status will update when the hotel receives verified confirmation.");}catch(e){setError(e.message);}finally{setLoading(false);}},[reference,phone]);
 useEffect(()=>{const onFocus=()=>{if(!isRequest)load();};window.addEventListener("focus",onFocus);return()=>window.removeEventListener("focus",onFocus);},[load,isRequest]);
 useEffect(()=>{if(!isRequest)load();},[load,isRequest]);
 async function pay(){if(busy)return;setBusy(true);setPayError("");setNotice("");try{const result=await call("initiate_payment",{booking_reference:reference,phone,payment_method:method,idempotency_key:crypto.randomUUID()});if(result.provider==="paystack"&&result.access_code){setNotice("Your secure Paystack checkout is opening here in Ari Assist. Card details are handled directly by Paystack.");await openPaystackPopup(result.access_code);setBusy(false);return;}if(result.checkout_url){setNotice("Your secure checkout is ready. You will return to Ari Assist after completing payment.");window.location.assign(result.checkout_url);return;}throw new Error("The secure payment page is not ready. Please try again.");}catch(e){setPayError(e.message||"We could not start payment. Please try again.");setBusy(false);}}
 const latest=(data?.receipts||[])[0];
 if(isRequest)return null;
 return <section className="ary-payment-card" aria-label="Booking payment">
  <div className="ary-payment-heading"><span className="ary-payment-icon"><LockKeyhole size={17}/></span><div><span className="ary-payment-kicker">SECURE BOOKING PAYMENT</span><h3>A secure, simple way to confirm your stay.</h3></div></div>
  {loading?<p className="ary-payment-muted">Checking your payment details…</p>:error?<div className="ary-payment-error" role="alert">{error}<button type="button" onClick={load}>Try again</button></div>:<>
   <div className="ary-payment-status"><span>Payment status</span><b>{label(data?.payment_status)}</b></div>
   <div className="ary-payment-amounts"><div><small>Confirmed booking total</small><strong>{naira(data?.total_amount)}</strong></div><div><small>Amount received</small><strong>{naira(data?.amount_paid)}</strong></div><div><small>Balance outstanding</small><strong>{naira(data?.balance_due)}</strong></div></div>
   {!data?.confirmed&&<p className="ary-payment-muted">Your request is with the hotel. Online payment becomes available after the team confirms your booking and final amount.</p>}
   {data?.can_pay&&<div className="ary-payment-actions"><label>Payment method<select value={method} onChange={e=>setMethod(e.target.value)}><option value="card">Card</option><option value="bank_transfer">Bank transfer</option><option value="ussd">USSD</option></select></label><button className="ary-payment-primary" onClick={pay} disabled={busy}>{busy?"Preparing secure payment…":data?.payment_status==="failed"||payError?"Retry payment":"Pay securely"} <ArrowUpRight size={15}/></button>{payError&&<p className="ary-payment-error" role="alert">{payError} You can retry securely or contact the hotel.</p>}<small className="ary-payment-muted">Your amount is calculated from the hotel-confirmed booking. For card payments, Paystack opens secure checkout over Ari Assist; card numbers and CVV never pass through Aryhills. Bank transfer and USSD are handled by the gateway.</small></div>}
   {data?.balance_due>0&&data?.confirmed&&data?.amount_paid>0&&<p className="ary-payment-muted">A deposit has been recorded. The remaining balance is due {data?.receipts?.[0]?.balance_due_at||"as agreed with the hotel"}.</p>}
   {data?.payment_status==="failed"&&<p className="ary-payment-retry">Your previous payment did not complete. Your booking details are safe; you can try again when ready.</p>}{data?.payment_status==="fully_paid"&&<p className="ary-payment-notice" role="status"><CheckCircle2 size={15}/>Thank you. Your payment has been verified. Your receipt is ready below; the hotel team will share any remaining arrival details directly.</p>}{data?.payment_status==="deposit_paid"&&<p className="ary-payment-notice" role="status"><CheckCircle2 size={15}/>Your deposit has been verified. The remaining balance is due at the hotel or on the date agreed with the reservations team.</p>}{data?.payment_status==="refunded"&&<p className="ary-payment-retry">This payment has been refunded. Please contact the reservations team on +234 805 030 3270 before making another payment.</p>}
   {notice&&<p className="ary-payment-notice" role="status"><ShieldCheck size={15}/>{notice}</p>}
   {latest&&<div className="ary-payment-receipt"><div><CheckCircle2 size={16}/><span><b>{latest.receipt_number}</b><small>Issued {new Date(latest.issued_at).toLocaleDateString("en-NG")}</small></span></div><a href={latest.receipt_url} target="_blank" rel="noreferrer"><Download size={14}/> Download receipt</a></div>}
   {(data?.receipts||[]).length>1&&<div className="ary-payment-receipt-list">{data.receipts.slice(1).map(r=><a key={r.receipt_number} href={r.receipt_url} target="_blank" rel="noreferrer">{r.receipt_number} · {naira(r.amount_paid)} <Download size={13}/></a>)}</div>}
   <button className="ary-payment-refresh" type="button" onClick={load} disabled={loading}><RefreshCw size={13}/> Refresh payment status</button>
  </>}
  <p className="ary-payment-foot">Payments are verified by the gateway before a receipt is issued. If you need help, contact Aryhills on <a href="tel:+2348050303270">+234 805 030 3270</a>.</p>
 </section>;
}
