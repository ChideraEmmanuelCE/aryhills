import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
const AdminAuthGate = lazy(() => import('./components/AdminAuthGate.jsx'));
const HeroScene = lazy(() => import('./components/HeroScene.jsx'));
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Menu, X, Waves, Trees, Utensils, Sparkles, MapPin, Clock3, Users, BedDouble } from 'lucide-react';

const rooms = [
  { name: 'Standard Room', tier: 'CLASSIC COLLECTION', price: '₦32,750', detail: 'A calm, considered space to settle in.', image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85', size: 'Queen bed · Sleeps 2' },
  { name: 'Classic Executive', tier: 'CLASSIC COLLECTION', price: '₦41,500', detail: 'Room to work, rest and stay a little longer.', image: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85', size: 'King bed · Sleeps 2' },
  { name: 'Luxury Executive', tier: 'LUXURY COLLECTION', price: '₦65,000', detail: 'Elevated finishes and generous breathing room.', image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85', size: 'King bed · Sleeps 2' },
  { name: 'Ambassadorial Suite', tier: 'SIGNATURE COLLECTION', price: '₦130,000', detail: 'Our most spacious expression of the Aryhills stay.', image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85', size: 'King bed · Sleeps 2' },
];

const venues = [
  { title: 'The Garden', price: '₦120,000', note: 'Weddings, vow ceremonies and outdoor gatherings.' },
  { title: 'Event Hall', price: '₦180,000', note: 'An intimate indoor setting for up to 100 guests.' },
  { title: 'Boardroom', price: '₦75,000', note: 'A focused space for meetings of up to 20 people.' },
];

const localDate = () => { const date = new Date(); const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, '0'); const day = String(date.getDate()).padStart(2, '0'); return `${year}-${month}-${day}`; };

function Reveal({ children, delay = 0, className = '' }) {
  return <motion.div
    className={className}
    initial={{ opacity: 0, y: 38, filter: 'blur(7px)' }}
    whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    viewport={{ once: true, amount: 0.18 }}
    transition={{ duration: 1.05, delay, ease: [.19, 1, .22, 1] }}
  >{children}</motion.div>;
}

export default function App() {
  if (window.location.pathname.startsWith('/admin')) return <Suspense fallback={<div className="admin-loading" role="status">Loading Aryhills workspace…</div>}><AdminAuthGate /></Suspense>;
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const closeOnDesktop = () => {
      if (window.innerWidth > 640) setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnDesktop);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeOnDesktop);
    };
  }, [menuOpen]);
  const heroRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress: pageProgress } = useScroll();
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroParallax = useTransform(heroProgress, [0, 1], [0, reduceMotion ? 0 : 115]);
  const heroScale = useTransform(heroProgress, [0, 1], [1, reduceMotion ? 1 : 1.12]);
  const [showHeroScene, setShowHeroScene] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
    let idleId;
    let timeoutId;
    const cancelScheduledLoad = () => {
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      idleId = undefined;
      timeoutId = undefined;
    };
    const scheduleScene = () => {
      cancelScheduledLoad();
      setShowHeroScene(false);
      if (!media.matches) return;
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setShowHeroScene(true), { timeout: 2200 });
      } else {
        timeoutId = window.setTimeout(() => setShowHeroScene(true), 1400);
      }
    };
    scheduleScene();
    media.addEventListener('change', scheduleScene);
    return () => {
      cancelScheduledLoad();
      media.removeEventListener('change', scheduleScene);
    };
  }, []);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2 guests');
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryType, setEnquiryType] = useState('room');
  const [enquiryRoom, setEnquiryRoom] = useState('');
  const [enquiryVenue, setEnquiryVenue] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const enquiryBusyRef = useRef(false);
  useEffect(() => { enquiryBusyRef.current = enquiryBusy; }, [enquiryBusy]);
  const [enquiryResult, setEnquiryResult] = useState(null);
  const [enquiryError, setEnquiryError] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState('');
  useEffect(() => {
    if (!enquiryOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(document.querySelectorAll('.enquiry-dialog button:not([disabled]), .enquiry-dialog input:not([disabled]), .enquiry-dialog select:not([disabled]), .enquiry-dialog textarea:not([disabled]), .enquiry-dialog a[href]')).filter(element => element.getAttribute('tabindex') !== '-1' && element.getAttribute('aria-hidden') !== 'true');
    const first = focusable()[0];
    first?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !enquiryBusyRef.current) {
        setEnquiryOpen(false);
        return;
      }
      if (event.key === 'Tab') {
        const items = focusable();
        if (!items.length) return;
        const firstItem = items[0];
        const lastItem = items[items.length - 1];
        if (event.shiftKey && document.activeElement === firstItem) {
          event.preventDefault();
          lastItem.focus();
        } else if (!event.shiftKey && document.activeElement === lastItem) {
          event.preventDefault();
          firstItem.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, [enquiryOpen]);
  const openEnquiry = (type = 'room', room = '', venue = '') => { setEnquiryType(type); setEnquiryRoom(room); setEnquiryVenue(venue); setEnquiryResult(null); setEnquiryError(''); setEnquiryOpen(true); };
  const submitEnquiry = async (event) => {
    event.preventDefault();
    if (enquiryBusyRef.current) return;
    setEnquiryError('');
    if (enquiryType === 'room' && (checkIn || checkOut)) {
      if (!checkIn || !checkOut) { setEnquiryError('Please select both check-in and check-out dates, or leave both blank.'); return; }
      if (checkIn < localDate()) { setEnquiryError('Check-in cannot be in the past.'); return; }
      if (checkOut <= checkIn) { setEnquiryError('Check-out must be at least one day after check-in.'); return; }
    }
    enquiryBusyRef.current = true;
    setEnquiryBusy(true);
    try {
      const response = await fetch(import.meta.env.VITE_SUPABASE_URL + '/functions/v1/guest-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
        body: JSON.stringify({ enquiry_type: enquiryType, contact_name: contactName, phone: contactPhone, email: contactEmail, check_in: enquiryType === 'room' ? checkIn || null : null, check_out: enquiryType === 'room' ? checkOut || null : null, guest_count: enquiryType === 'room' ? Number.parseInt(guests, 10) || 2 : null, room_type: enquiryRoom || null, venue: enquiryVenue || null, message: enquiryMessage, website: websiteTrap })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'We could not submit your enquiry. Please try again.');
      setEnquiryResult(data);
    } catch (error) { setEnquiryError(error.message || 'Connection problem. Please try again.'); }
    finally { enquiryBusyRef.current = false; setEnquiryBusy(false); }
  };
  const nav = [['Stay', '#rooms'], ['Experience', '#experience'], ['Spaces & events', '#spaces'], ['Gallery', '#gallery'], ['Our story', '#story']];
  const scrollTo = (id) => { document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' }); setMenuOpen(false); };

  return <main>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <motion.div className="scroll-progress" style={{ scaleX: pageProgress }} aria-hidden="true" />
    <div className="announcement"><span>ILESA, OSUN STATE</span><span className="announcement-line" /><span>A HILLTOP RETREAT ABOVE THE EVERYDAY</span><a href="tel:+2348050303270">+234 805 030 3270 <ArrowUpRight size={12}/></a></div>
    <header className="nav-wrap">
      <a className="wordmark" href="#"><span className="wordmark-symbol">A</span><span>ARYHILLS<small>HOTEL & TOWERS</small></span></a>
      <nav>{nav.map(([label, id]) => <button key={id} onClick={() => scrollTo(id)}>{label}</button>)}</nav>
      <button className="nav-book" onClick={() => scrollTo('#booking')}>Reserve a stay <ArrowUpRight size={15}/></button>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen} aria-controls="mobile-navigation">{menuOpen ? <X/> : <Menu/>}</button>
    </header>
    {menuOpen && <nav className="mobile-menu" id="mobile-navigation" aria-label="Mobile navigation">{nav.map(([label,id]) => <button key={id} onClick={() => scrollTo(id)}>{label}<ArrowUpRight size={16}/></button>)}<button onClick={() => scrollTo('#booking')}>Reserve a stay <ArrowUpRight size={16}/></button></nav>}

    <section className="hero" id="main-content" tabIndex="-1" ref={heroRef}>
      <motion.div className="hero-image" style={{ y: heroParallax, scale: heroScale }} />
      <div className="hero-shade" />
      {showHeroScene && <Suspense fallback={null}><HeroScene /></Suspense>}
      <div className="hero-copy">
        <motion.div className="eyebrow light" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}><span /> A QUIETER KIND OF HOTEL</motion.div>
        <motion.h1 initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: .16, delayChildren: .36 } } }}>
          <motion.span className="hero-title-line" variants={{ hidden: { opacity: 0, y: 34, clipPath: 'inset(0 0 100% 0)' }, visible: { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', transition: { duration: 1.05, ease: [.19, 1, .22, 1] } } }}>Find your</motion.span>
          <motion.em className="hero-title-line" variants={{ hidden: { opacity: 0, y: 34, clipPath: 'inset(0 0 100% 0)' }, visible: { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', transition: { duration: 1.15, ease: [.19, 1, .22, 1] } } }}>higher ground.</motion.em>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .65 }}>A thoughtful hilltop stay in Ilesa. Unhurried mornings, warm hospitality and room to breathe.</motion.p>
        <motion.button className="text-link light-link" onClick={() => scrollTo('#experience')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .8 }}>Discover Aryhills <ArrowDown size={15}/></motion.button>
      </div>
      <div className="hero-index"><span>01</span><i/><span>04</span></div>
      <div className="hero-caption"><MapPin size={13}/> KAJOLA STREET, ILESA</div>
    </section>

    <section className="booking-shell" id="booking">
      <div className="booking-intro"><span className="eyebrow">YOUR STAY, YOUR PACE</span><strong>Make room for a better stay.</strong></div>
      <div className="booking-fields">
        <label><span>CHECK IN</span><div><CalendarDays size={16}/><input type="date" min={localDate()} value={checkIn} onChange={e => { setCheckIn(e.target.value); if (checkOut && e.target.value && checkOut <= e.target.value) setCheckOut(''); }}/></div></label>
        <label><span>CHECK OUT</span><div><CalendarDays size={16}/><input type="date" min={checkIn || localDate()} value={checkOut} onChange={e => setCheckOut(e.target.value)}/></div></label>
        <label><span>GUESTS</span><div><Users size={16}/><select value={guests} onChange={e => setGuests(e.target.value)}><option>1 guest</option><option>2 guests</option><option>3 guests</option><option>4 guests</option><option>5+ guests</option></select><ChevronDown size={14}/></div></label>
        <button className="booking-submit" onClick={() => openEnquiry('room')}>Check availability <ArrowUpRight size={16}/></button>
      </div>
      <p className="booking-note"><Check size={13}/> Direct reservations · Pay at the hotel · No booking fees</p>
    </section>

    <section className="intro section-pad" id="story">
      <Reveal><div className="eyebrow"><span/> THE ART OF ARRIVING</div><h2>A little above<br/>the <em>everyday.</em></h2></Reveal>
      <Reveal delay={.15}><div className="intro-aside"><p>Set on a quiet hilltop on Kajola Street, Aryhills is a modern boutique hotel shaped around the things that matter: a comfortable room, a warm welcome and the freedom to slow down.</p><button className="text-link" onClick={() => scrollTo('#experience')}>The Aryhills experience <ArrowUpRight size={15}/></button></div></Reveal>
      <div className="intro-photo"><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=90" alt="Warm, contemporary hotel lounge" loading="lazy" decoding="async"/><div className="photo-stamp">A PLACE<br/>TO EXHALE</div></div>
    </section>

    <section className="experience section-pad" id="experience">
      <Reveal><div className="section-heading"><div><div className="eyebrow"><span/> THE EXPERIENCE</div><h2>Thoughtful in<br/><em>every detail.</em></h2></div><p>Not just somewhere to stay. A setting that makes the time away feel like time well spent.</p></div></Reveal>
      <div className="experience-grid">
        <Reveal className="experience-card"><div className="experience-icon"><Waves/></div><span>01 / UNWIND</span><h3>Pool & gardens</h3><p>Green grounds, quiet corners and a pool made for long, easy afternoons.</p></Reveal>
        <Reveal delay={.1} className="experience-card"><div className="experience-icon"><Utensils/></div><span>02 / GATHER</span><h3>Restaurant & bar</h3><p>Good food, easy conversation and a relaxed end to the day.</p></Reveal>
        <Reveal delay={.2} className="experience-card"><div className="experience-icon"><Trees/></div><span>03 / RESET</span><h3>Hilltop calm</h3><p>Open horizons and a little distance from the noise of everyday life.</p></Reveal>
        <Reveal delay={.3} className="experience-card"><div className="experience-icon"><Sparkles/></div><span>04 / FEEL AT HOME</span><h3>Warm service</h3><p>Attentive, human hospitality that makes everything feel effortless.</p></Reveal>
      </div>
    </section>

    <section className="rooms section-pad" id="rooms">
      <Reveal><div className="section-heading"><div><div className="eyebrow"><span/> STAY A LITTLE LONGER</div><h2>Spaces to call<br/><em>your own.</em></h2></div><button className="text-link" onClick={() => scrollTo('#booking')}>Explore all rooms <ArrowUpRight size={15}/></button></div></Reveal>
      <div className="room-grid">{rooms.map((room, i) => <Reveal key={room.name} delay={i * .08} className="room-card"><div className="room-image"><img src={room.image} alt={room.name} loading="lazy" decoding="async"/><span className="room-count">0{i+1} / 04</span><button aria-label={'Enquire about '+room.name} onClick={() => openEnquiry('room', room.name)}><ArrowUpRight/></button></div><div className="room-meta"><span>{room.tier}</span><span>{room.size}</span></div><h3>{room.name}</h3><p>{room.detail}</p><div className="room-price"><strong>{room.price}</strong><span> / night</span></div></Reveal>)}</div>
      <p className="rate-note">Rates are indicative and subject to confirmation by the hotel. Complimentary breakfast included. Pay at the hotel.</p>
    </section>

    <section className="interlude" id="gallery"><img src="https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2000&q=90" alt="Resort swimming pool surrounded by greenery" loading="lazy" decoding="async"/><div className="interlude-overlay"/><Reveal className="interlude-copy"><div className="eyebrow light"><span/> THE SLOWER HOURS</div><h2>Stay for the<br/><em>feeling.</em></h2><p>Come down for breakfast. Spend the afternoon by the water. Let the evening take its time.</p><button className="text-link light-link" onClick={() => scrollTo('#booking')}>Plan your escape <ArrowUpRight size={15}/></button></Reveal></section>

    <section className="spaces section-pad" id="spaces">
      <Reveal><div className="section-heading"><div><div className="eyebrow"><span/> MADE FOR MOMENTS</div><h2>Gather well.<br/><em>Celebrate fully.</em></h2></div><p>From meaningful meetings to celebrations worth remembering, find a space that brings people together.</p></div></Reveal>
      <div className="venue-list">{venues.map((venue, i) => <Reveal key={venue.title} className="venue-row"><span className="venue-number">0{i+1}</span><div><h3>{venue.title}</h3><p>{venue.note}</p></div><strong>From {venue.price}</strong><button onClick={() => openEnquiry('event', '', venue.title)}><ArrowUpRight/></button></Reveal>)}</div>
    </section>

    <section className="final-cta"><div className="cta-orb"/><Reveal><div className="eyebrow light"><span/> YOUR PLACE ON THE HILL</div><h2>Whenever you're<br/><em>ready to unwind.</em></h2><p>We'll take care of the welcome. You take care of the moment.</p><button className="cta-button" onClick={() => scrollTo('#booking')}>Make a reservation <ArrowUpRight size={16}/></button></Reveal></section>


    {enquiryOpen && <div className="enquiry-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !enquiryBusy) setEnquiryOpen(false); }}>
      <section className="enquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="enquiry-title" aria-describedby="enquiry-description">
        <button className="enquiry-close" type="button" aria-label="Close enquiry form" disabled={enquiryBusy} onClick={() => setEnquiryOpen(false)}>×</button>
        {!enquiryResult ? <>
          <div className="eyebrow"><span/> A NOTE TO ARYHILLS</div>
          <h2 id="enquiry-title">{enquiryType === 'event' ? 'Plan something memorable.' : 'Let’s plan your stay.'}</h2>
          <p className="enquiry-intro" id="enquiry-description">Share a few details and our team will get back to you to confirm availability, current rates and next steps. This is an enquiry, not a confirmed booking.</p>
          {enquiryRoom && <div className="enquiry-selected">ROOM OF INTEREST <strong>{enquiryRoom}</strong></div>}
          {enquiryVenue && <div className="enquiry-selected">SPACE OF INTEREST <strong>{enquiryVenue}</strong></div>}
          <form className="enquiry-form" onSubmit={submitEnquiry} aria-busy={enquiryBusy}>
            <label>Your name<input required minLength="2" maxLength="120" autoComplete="name" value={contactName} onChange={e=>setContactName(e.target.value)} placeholder="Full name"/></label>
            <div className="enquiry-form-row">
              <label>Phone number<input required type="tel" autoComplete="tel" value={contactPhone} onChange={e=>setContactPhone(e.target.value)} placeholder="+234…"/></label>
              <label>Email address<input type="email" autoComplete="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} placeholder="Optional"/></label>
            </div>
            {enquiryType === 'room' && <div className="enquiry-form-row"><label>Check-in<input type="date" min={localDate()} value={checkIn} onChange={e=>{setCheckIn(e.target.value);if(checkOut&&e.target.value&&checkOut<=e.target.value)setCheckOut('');}}/></label><label>Check-out<input type="date" min={checkIn || localDate()} value={checkOut} onChange={e=>setCheckOut(e.target.value)}/></label></div>}
            {enquiryType === 'room' && <label>Guests<select value={guests} onChange={e=>setGuests(e.target.value)}><option>1 guest</option><option>2 guests</option><option>3 guests</option><option>4 guests</option><option>5 guests</option></select></label>}
            <label>{enquiryType === 'event' ? 'Event details' : 'Anything else we should know?'}<textarea rows="3" maxLength="2000" value={enquiryMessage} onChange={e=>setEnquiryMessage(e.target.value)} placeholder={enquiryType === 'event' ? 'Date, number of attendees and the kind of event…' : 'Room preferences, arrival time or special requests…'}/></label>
            <label className="enquiry-honeypot" aria-hidden="true">Website<input tabIndex="-1" autoComplete="off" value={websiteTrap} onChange={e=>setWebsiteTrap(e.target.value)}/></label>
            {enquiryError && <p className="enquiry-error" role="alert">{enquiryError}</p>}
            <button className="enquiry-submit" type="submit" disabled={enquiryBusy}>{enquiryBusy ? 'Sending enquiry…' : 'Send enquiry'} <ArrowUpRight size={16}/></button>
          </form>
        </> : <div className="enquiry-success" role="status" aria-live="polite"><div className="enquiry-success-mark" aria-hidden="true"><Check/></div><div className="eyebrow"><span/> ENQUIRY RECEIVED</div><h2 id="enquiry-title">Thank you. We’ll be in touch.</h2><p>{enquiryResult.message}</p><div className="enquiry-reference">REFERENCE <strong>{enquiryResult.reference}</strong></div><button className="enquiry-submit" onClick={()=>setEnquiryOpen(false)}>Close</button></div>}
      </section>
    </div>}
    <footer><div className="footer-main"><a className="wordmark footer-mark" href="#"><span className="wordmark-symbol">A</span><span>ARYHILLS<small>HOTEL & TOWERS</small></span></a><p>A quieter kind of hotel.<br/>Perched above it all in Ilesa.</p><div className="footer-contact"><span>FIND US</span><p>Kajola Street, Ilesa,<br/>Osun State, Nigeria</p><a href="tel:+2348050303270">+234 805 030 3270 <ArrowUpRight size={13}/></a></div><div className="footer-links"><span>EXPLORE</span>{nav.map(([label,id]) => <button key={id} onClick={() => scrollTo(id)}>{label}</button>)}</div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Aryhills Hotel & Towers</span><span>MADE FOR THE ART OF ARRIVING.</span><a href="https://aryhills.com/policies">Hotel policies <ArrowUpRight size={12}/></a></div></footer>
  </main>;
}