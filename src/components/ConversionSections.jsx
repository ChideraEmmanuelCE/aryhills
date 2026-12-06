import { Waves, Utensils, Wifi, Trees, Building2, CalendarDays } from 'lucide-react';

const amenities = [
  { label: 'Swimming pool', Icon: Waves },
  { label: 'Restaurant & bar', Icon: Utensils },
  { label: 'Wi-Fi', Icon: Wifi },
  { label: 'Gardens', Icon: Trees },
  { label: 'Event spaces', Icon: CalendarDays },
  { label: '20-seat boardroom', Icon: Building2 }
];

export function AmenitiesStrip(){
  return <section className="amenities-strip" aria-label="Hotel amenities">
    <div className="amenities-strip-inner">{amenities.map(({label,Icon})=><div className="amenity-item" key={label}><Icon size={18} strokeWidth={1.5} aria-hidden="true"/><span>{label}</span></div>)}</div>
  </section>;
}

export function BookingTrustStrip(){
  return <section className="booking-trust-strip" aria-label="Booking information">
    <div><span className="trust-mark" aria-hidden="true">01</span><p><strong>Book directly</strong><small>Speak with the Aryhills team</small></p></div>
    <div><span className="trust-mark" aria-hidden="true">02</span><p><strong>Hotel-confirmed rates</strong><small>Availability and final rates are confirmed by staff</small></p></div>
    <div><span className="trust-mark" aria-hidden="true">03</span><p><strong>Secure payment after confirmation</strong><small>Full payment or deposit, with any balance agreed by the hotel</small></p></div>
  </section>;
}

const faqs = [
  {q:'What time are check-in and check-out?',a:'Check-in begins at 1:00 PM and check-out is by 12:00 PM. Early arrival is subject to room availability and confirmation by the hotel.'},
  {q:'What is the cancellation and refund policy?',a:'Please contact the hotel at least one week before arrival for cancellation or amendment guidance. Refund eligibility and timing must be confirmed directly by the hotel.'},
  {q:'Which payment methods are accepted? Do I pay at the hotel?',a:'After the hotel confirms your booking and final amount, you can pay securely online by card, bank transfer or USSD. Paystack is the primary gateway, with Flutterwave available as a configured fallback. Depending on the hotel’s payment setting, full payment or a deposit is due online; any remaining balance is payable at the hotel or as agreed with staff.'},
  {q:'Is Wi-Fi available? Is parking available?',a:'Wi-Fi is listed among the hotel facilities. Please contact the team to confirm current parking arrangements.'},
  {q:'Can the hotel arrange airport transfers or local transport?',a:'Transport and airport-pickup arrangements are confirmed individually by the hotel team. Share your arrival airport, date and time when making an enquiry.'},
  {q:'Is breakfast included with every room?',a:'Most room categories include complimentary breakfast for one guest, but inclusions vary by room. The team will confirm the breakfast arrangement for your selected room.'},
  {q:'How far ahead should I book an event, and is a deposit required?',a:'Event lead times and deposit requirements depend on the date, venue and event details. Share your preferred date, guest count and event type so the events team can confirm the terms.'}
];

export function FAQSection(){
  return <section className="faq-section section-pad" id="faq">
    <div className="faq-heading"><div><div className="eyebrow"><span/> A FEW HELPFUL DETAILS</div><h2>Good to <em>know.</em></h2></div><p>Clear answers before you arrive. If something needs a personal touch, our team is happy to help.</p></div>
    <div className="faq-list">{faqs.map((item,index)=><details className="faq-item" key={item.q}><summary><span>{item.q}</span><span className="faq-plus" aria-hidden="true">+</span></summary><p>{item.a}</p></details>)}</div>
  </section>;
}
