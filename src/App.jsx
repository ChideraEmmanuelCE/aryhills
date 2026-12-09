import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
const AdminAuthGate = lazy(() => import('./components/AdminAuthGate.jsx'));
const PasswordRecovery = lazy(() => import('./components/PasswordRecovery.jsx'));
const GallerySection = lazy(() => import('./components/GallerySection.jsx'));
const ExploreSection = lazy(() => import('./components/ExploreSection.jsx'));
const GuestExperienceHub = lazy(() => import('./components/GuestExperienceHub.jsx'));
const BookingConcierge = lazy(() => import('./components/BookingConcierge.jsx'));
import BrandedDatePicker from './components/BrandedDatePicker.jsx';
import ReservationTicket from './components/ReservationTicket.jsx';
import { AmenitiesStrip, BookingTrustStrip, FAQSection } from './components/ConversionSections.jsx';
import { useLanguage, languages } from './i18n.js';
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Menu, X, Waves, Trees, Utensils, Sparkles, MapPin, Clock3, Users, BedDouble } from 'lucide-react';

const heroSlides = [{"title":"The Aryhills welcome","label":"A HILLTOP RETREAT","image":"https://aryhills.com/__l5e/assets-v1/ba11e418-8502-4178-bc4d-6223ed23e5e2/aryhills-hotel-exterior-03.jpg"},{"title":"Pool & gardens","label":"SLOW AFTERNOONS","image":"https://aryhills.com/images/hotel/cards/aryhills-pool-01-card.jpg"},{"title":"Restaurant","label":"A PLACE AT THE TABLE","image":"https://aryhills.com/images/hotel/cards/aryhills-restaurant-01-card.jpg"},{"title":"Lounge & bar","label":"EVENINGS AT ARYHILLS","image":"https://aryhills.com/images/hotel/cards/aryhills-bar-01-card.jpg"},{"title":"Rooms & suites","label":"REST, REFINED","image":"https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-01-card.jpg"}];

const rooms = [
  { name: 'Standard Room', tier: 'CLASSIC ROOMS', price: '₦32,750', detail: 'A refined classic room with complimentary breakfast, calm interiors and pool access.', image: 'https://aryhills.com/images/hotel/cards/aryhills-standard-room-01-card.jpg', size: 'Queen bed · Sleeps 2' },
  { name: 'Classic Deluxe Room', tier: 'CLASSIC ROOMS', price: '₦37,250', detail: 'A more spacious classic room with softer finishes and breakfast included.', image: 'https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-01-card.jpg', size: 'Queen bed · Sleeps 2' },
  { name: 'Classic Executive Room', tier: 'CLASSIC ROOMS', price: '₦41,500', detail: 'An executive-tier classic room designed for longer, more productive stays.', image: 'https://aryhills.com/images/hotel/cards/aryhills-executive-room-01-card.jpg', size: 'King bed · Sleeps 2' },
  { name: 'Classic Private Suite', tier: 'CLASSIC ROOMS', price: '₦57,500', detail: 'A private suite with a separate sitting area for a little more room to unwind.', image: 'https://aryhills.com/images/hotel/cards/aryhills-private-suite-01-card.jpg', size: 'King bed · Sleeps 2' },
  { name: 'Luxury Executive', tier: 'LUXURY ROOMS & SUITES', price: '₦65,000', detail: 'The entry to the Luxury collection, with elevated finishes and generous space.', image: 'https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-01-card.jpg', size: 'King bed · Sleeps 2' },
  { name: 'Luxury Royal Executive', tier: 'LUXURY ROOMS & SUITES', price: '₦70,000', detail: 'A refined step up, with more room and richer finishes.', image: 'https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-01-card.jpg', size: 'King bed · Sleeps 2' },
  { name: 'Luxury Apartment', tier: 'LUXURY ROOMS & SUITES', price: '₦90,000', detail: 'A luxury apartment with breakfast, Wi-Fi, pool access and kitchen items on request.', image: 'https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-01-card.jpg', size: 'Apartment' },
  { name: 'Luxury Private Suite', tier: 'LUXURY ROOMS & SUITES', price: '₦120,000', detail: 'A private suite with a distinct sitting area and refined comfort throughout.', image: 'https://aryhills.com/images/hotel/cards/aryhills-luxury-private-suite-01-card.jpg', size: 'King bed · Sleeps 2' },
  { name: 'Luxury Ambassadorial Suite', tier: 'LUXURY ROOMS & SUITES', price: '₦130,000', detail: 'The flagship ambassadorial suite and the most spacious room in the Luxury tier.', image: 'https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-01-card.jpg', size: 'King bed · Sleeps 2' },
  { name: 'Exclusive Deluxe Room', tier: 'EXCLUSIVE ROOMS', price: '₦55,000', detail: 'A deluxe room in the Exclusive collection, with premium finishes throughout.', image: 'https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-01-card.jpg', size: 'King bed' },
  { name: 'Tower Studio Apartment', tier: 'TOWER APARTMENTS', price: '₦43,500', detail: 'A self-contained studio in Aryhills Tower with pool access at the main hotel.', image: 'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-01-card.jpg', size: 'Queen bed' },
  { name: 'Tower Two-Bedroom · Mini Lounge', tier: 'TOWER APARTMENTS', price: '₦90,000', detail: 'A two-bedroom tower apartment with a mini lounge, suited to small families.', image: 'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-03-card.jpg', size: '2 bedrooms' },
  { name: 'Tower Two-Bedroom · Living Room', tier: 'TOWER APARTMENTS', price: '₦110,000', detail: 'A two-bedroom tower apartment with a full living room for longer stays.', image: 'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-05-card.jpg', size: '2 bedrooms' },
];

const venues = [
  { title: 'The Garden', price: '₦120,000', note: 'Weddings, vow ceremonies, picnics and outdoor gatherings.', detail: 'A landscaped garden for celebrations and open-air occasions, framed by the hotel grounds.', image: 'https://aryhills.com/images/hotel/cards/aryhills-garden-01-card.jpg', label: 'OUTDOOR CELEBRATIONS', type: 'EVENT SPACE' },
  { title: 'Poolside', price: '₦95,000', note: 'Events, picnics, reunions and social gatherings.', detail: 'A poolside setting for relaxed celebrations and get-togethers.', image: 'https://aryhills.com/images/hotel/cards/aryhills-pool-01-card.jpg', label: 'BY THE WATER', type: 'EVENT SPACE' },
  { title: '100-Capacity Event Hall', price: '₦180,000', note: 'Capacity up to 100 guests · Confirm layout and setup with the team.', detail: 'An indoor venue for celebrations, reunions and get-togethers. Aryhills lists capacity for up to 100 guests.', image: 'https://aryhills.com/images/hotel/cards/aryhills-board-room-01-card.jpg', label: 'UP TO 100 GUESTS', type: 'EVENT SPACE' },
  { title: 'Restaurant Event Space', price: '₦80,000', note: 'Smaller events, reunions and social gatherings.', detail: 'The hotel restaurant space is available for smaller private events and gatherings.', image: 'https://aryhills.com/images/hotel/cards/aryhills-restaurant-01-card.jpg', label: 'DINING & GATHERING', type: 'EVENT SPACE' },
  { title: 'Boardroom', price: '₦75,000', note: 'Up to 20 people · Projector, direct intercom and free Wi-Fi.', detail: 'A private meeting facility for board meetings, presentations and workshops.', image: 'https://aryhills.com/images/hotel/cards/aryhills-board-room-01-card.jpg', label: 'MEETINGS & BUSINESS', type: 'MEETING FACILITY' },
];

const localDate = () => { const date = new Date(); const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, '0'); const day = String(date.getDate()).padStart(2, '0'); return `${year}-${month}-${day}`; };
const countNights = (start, end) => start && end && end > start ? Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) : 0;
const countries = [
  {code:'NG',name:'Nigeria',currency:'NGN',locale:'en-NG',languages:['en','yo','ha','ig'],defaultLanguage:'en'},
  {code:'GB',name:'United Kingdom',currency:'GBP',locale:'en-GB',languages:['en'],defaultLanguage:'en'},
  {code:'US',name:'United States',currency:'USD',locale:'en-US',languages:['en','es'],defaultLanguage:'en'},
  {code:'DE',name:'Germany',currency:'EUR',locale:'de-DE',languages:['de','en','tr'],defaultLanguage:'de'},
  {code:'ES',name:'Spain',currency:'EUR',locale:'es-ES',languages:['es','ca','gl','eu','en'],defaultLanguage:'es'},
  {code:'FR',name:'France',currency:'EUR',locale:'fr-FR',languages:['fr','en','ar'],defaultLanguage:'fr'},
  {code:'CA',name:'Canada',currency:'CAD',locale:'en-CA',languages:['en','fr'],defaultLanguage:'en'},
  {code:'AE',name:'United Arab Emirates',currency:'AED',locale:'ar-AE',languages:['ar','en'],defaultLanguage:'ar'},
  {code:'SA',name:'Saudi Arabia',currency:'SAR',locale:'ar-SA',languages:['ar','en'],defaultLanguage:'ar'},
  {code:'GH',name:'Ghana',currency:'GHS',locale:'en-GH',languages:['en'],defaultLanguage:'en'},
  {code:'KE',name:'Kenya',currency:'KES',locale:'sw-KE',languages:['sw','en'],defaultLanguage:'sw'},
  {code:'ZA',name:'South Africa',currency:'ZAR',locale:'zu-ZA',languages:['zu','xh','af','st','tn','nso','ts','ss','ve','nr','en'],defaultLanguage:'zu'},
  {code:'IT',name:'Italy',currency:'EUR',locale:'it-IT',languages:['it','en'],defaultLanguage:'it'},
  {code:'NL',name:'Netherlands',currency:'EUR',locale:'nl-NL',languages:['nl','en'],defaultLanguage:'nl'},
  {code:'PT',name:'Portugal',currency:'EUR',locale:'pt-PT',languages:['pt','en'],defaultLanguage:'pt'},
  {code:'IN',name:'India',currency:'INR',locale:'hi-IN',languages:['hi','en'],defaultLanguage:'hi'},
  {code:'CN',name:'China',currency:'CNY',locale:'zh-CN',languages:['zh','en'],defaultLanguage:'zh'},
  {code:'JP',name:'Japan',currency:'JPY',locale:'ja-JP',languages:['ja','en'],defaultLanguage:'ja'},
  {code:'CH',name:'Switzerland',currency:'CHF',locale:'de-CH',languages:['de','fr','it','en'],defaultLanguage:'de'},
  {code:'AU',name:'Australia',currency:'AUD',locale:'en-AU',languages:['en'],defaultLanguage:'en'},
  {code:'IE',name:'Ireland',currency:'EUR',locale:'en-IE',languages:['en'],defaultLanguage:'en'},
  {code:'QA',name:'Qatar',currency:'QAR',locale:'ar-QA',languages:['ar','en'],defaultLanguage:'ar'},
  {code:'BR',name:'Brazil',currency:'BRL',locale:'pt-BR',languages:['pt','en'],defaultLanguage:'pt'},
  {code:'MX',name:'Mexico',currency:'MXN',locale:'es-MX',languages:['es','en'],defaultLanguage:'es'}
];
const easterSunday = year => {
  const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;
  return new Date(year,month-1,day);
};
const seasonalWindow = (date,start,end) => date >= start && date <= end;
const getSeasonalTheme = (countryCode, now = new Date()) => {
  const year=now.getFullYear(), month=now.getMonth(), day=now.getDate();
  if ((month===11 && day>=1) || (month===0 && day<=6)) return 'christmas';
  if (countryCode==='CN') {
    const lunarNewYear={2025:'2025-01-29',2026:'2026-02-17',2027:'2027-02-06',2028:'2028-01-26',2029:'2029-02-13',2030:'2030-02-03',2031:'2031-01-23',2032:'2032-02-11',2033:'2033-01-31',2034:'2034-02-19',2035:'2035-02-08'};
    const date=lunarNewYear[year];
    if(date){const start=new Date(date+'T00:00:00');const end=new Date(start);end.setDate(end.getDate()+15);if(seasonalWindow(now,start,end))return 'lunar-new-year';}
  }
  if (countryCode==='IN') {
    const diwaliDates={2026:'2026-11-08',2027:'2027-10-29',2028:'2028-10-17',2029:'2029-11-05',2030:'2030-10-26',2031:'2031-11-14',2032:'2032-11-02',2033:'2033-10-22',2034:'2034-11-10',2035:'2035-10-30'};
    const date=diwaliDates[year];
    if(date){const start=new Date(date+'T00:00:00');const end=new Date(start);end.setDate(end.getDate()+2);if(seasonalWindow(now,start,end))return 'diwali';}
  }
  if (['NG','GB','US','DE','ES','FR','CA','GH','KE','ZA','IT','NL','PT','AU','IE','BR','MX'].includes(countryCode)) {
    const easter=easterSunday(year), start=new Date(easter);start.setDate(start.getDate()-7);const end=new Date(easter);end.setDate(end.getDate()+2);
    if(seasonalWindow(now,start,end))return 'easter';
  }
  if (['AE','SA','QA'].includes(countryCode)) {
    try {const parts=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',day:'numeric'}).formatToParts(now);const m=Number(parts.find(x=>x.type==='month')?.value),d=Number(parts.find(x=>x.type==='day')?.value);if((m===10&&d<=5)||(m===12&&d>=8&&d<=13))return 'eid';} catch {}
  }
  return 'none';
};
const formatPrice = (amount, currency, locale, rates) => {
  const rate = currency === 'NGN' ? 1 : rates?.[currency];
  if (!Number.isFinite(rate)) return currency === 'NGN' ? new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(amount) : `— ${currency}`;
  return new Intl.NumberFormat(locale || 'en-NG',{style:'currency',currency,maximumFractionDigits:0}).format(amount * rate);
};
const amountFromPrice = price => Number(String(price).replace(/[^\d]/g,''));

function Reveal({ children, delay = 0, className = '' }) {
  const reduced = useReducedMotion();
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const simplify = reduced || touch;
  return <motion.div
    className={className}
    initial={simplify ? false : { opacity: 0, y: 22 }}
    whileInView={simplify ? undefined : { opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={simplify ? { duration: 0 } : { duration: .62, delay: Math.min(delay, .16), ease: [.19, 1, .22, 1] }}
  >{children}</motion.div>;
}

export default function App() {
  const path = window.location.pathname;
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const queryParams = new URLSearchParams(window.location.search);
  const isPasswordRecovery = hashParams.get('type') === 'recovery' || queryParams.get('type') === 'recovery' || queryParams.get('auth') === 'recovery';
  const isOperationsLogin = path.startsWith('/admin') || path.startsWith('/staff');
  if (isPasswordRecovery) return <Suspense fallback={<div className="admin-loading" role="status">Preparing secure password reset…</div>}><PasswordRecovery /></Suspense>;
  return isOperationsLogin
    ? <Suspense fallback={<div className="admin-loading" role="status">Loading Aryhills workspace…</div>}><AdminAuthGate /></Suspense>
    : <HotelSite />;
}

function HotelSite() {
  const { t, code, setCode } = useLanguage();
  const [countryCode, setCountryCode] = useState(() => { try { return localStorage.getItem('aryhills-country') || 'NG'; } catch { return ''; } });
  const [showLocaleSetup, setShowLocaleSetup] = useState(() => { try { return !localStorage.getItem('aryhills-country'); } catch { return true; } });
  const [currencyRates, setCurrencyRates] = useState(null);
  const selectedCountry = countries.find(country => country.code === countryCode) || countries[0];
  const [seasonalNow, setSeasonalNow] = useState(() => new Date());
  useEffect(() => { const interval = window.setInterval(() => setSeasonalNow(new Date()), 60 * 60 * 1000); return () => window.clearInterval(interval); }, []);
  const seasonalTheme = getSeasonalTheme(selectedCountry.code, seasonalNow);
  const previewCountry = value => { const next = countries.find(country => country.code === value); if (!next) return; setCountryCode(value); };
  const currentLanguage = languages.find(language => language.code === code) || languages[0];
  const countryName = country => { try { return new Intl.DisplayNames([currentLanguage.locale || 'en'], { type: 'region' }).of(country.code) || country.name; } catch { return country.name; } };
  useEffect(() => {
    if (!showLocaleSetup) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [showLocaleSetup]);
  useEffect(() => {
    if (!showLocaleSetup) return;
    const dialog = document.querySelector('.locale-setup-panel');
    const previousFocus = document.activeElement;
    const focusable = () => Array.from(dialog?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || []);
    dialog?.querySelector('.locale-panel-close')?.focus();
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        setShowLocaleSetup(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [showLocaleSetup]);
  const currency = selectedCountry.currency;
  const money = amount => formatPrice(amount, currency, selectedCountry.locale, currencyRates);
  const saveCountry = value => { setCountryCode(value); try { localStorage.setItem('aryhills-country', value); } catch {} };
  const [menuOpen, setMenuOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [languageSearch, setLanguageSearch] = useState('');
  useEffect(() => { let active = true; fetch('https://open.er-api.com/v6/latest/NGN').then(response => { if (!response.ok) throw new Error('Exchange rates unavailable'); return response.json(); }).then(data => { if (active && data.result === 'success') setCurrencyRates(data.rates); }).catch(() => {}); return () => { active = false; }; }, []);
  const [selectedRoom, setSelectedRoom] = useState(null);
  useEffect(() => {
    if (!selectedRoom) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    const dialog = document.querySelector('.room-detail-dialog');
    const focusable = () => Array.from(dialog?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || []).filter(element => element.getAttribute('aria-hidden') !== 'true');
    const closeButton = dialog?.querySelector('.room-detail-close');
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedRoom(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    closeButton?.focus();
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, [selectedRoom]);
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const closeOnDesktop = () => {
      if (window.innerWidth > 640) setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeOnDesktop);
    };
  }, [menuOpen]);
  const heroRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  useEffect(() => {
    heroSlides.forEach(({ image }) => {
      const preload = new window.Image();
      preload.decoding = 'async';
      preload.src = image;
    });
  }, []);
  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => setHeroSlideIndex(index => (index + 1) % heroSlides.length), 6200);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);
  const { scrollYProgress: pageProgress } = useScroll();
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroParallax = useTransform(heroProgress, [0, 1], [0, reduceMotion ? 0 : 115]);
  const heroScale = useTransform(heroProgress, [0, 1], [1, reduceMotion ? 1 : 1.12]);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');
  const [guestPickerOpen, setGuestPickerOpen] = useState(false);
  const [roomCount, setRoomCount] = useState('1');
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
    if (!guestPickerOpen) return;
    const closeOnOutside = (event) => {
      if (!event.target.closest('.guest-picker')) setGuestPickerOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setGuestPickerOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [guestPickerOpen]);
  const stayNights = countNights(checkIn, checkOut);
  const selectedBookingRoom = rooms.find(room => room.name === enquiryRoom) || null;
  const selectedRoomRate = selectedBookingRoom ? Number(selectedBookingRoom.price.replace(/[^\d]/g, '')) : 0;
  const estimatedStayTotal = selectedRoomRate && stayNights ? selectedRoomRate * stayNights * Number(roomCount) : 0;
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
  const openEnquiry = (type = 'room', room = '', venue = '', note = '') => { setEnquiryType(type); setEnquiryRoom(room); setEnquiryVenue(venue); setEnquiryMessage(note); setRoomCount('1'); setEnquiryResult(null); setEnquiryError(''); setEnquiryOpen(true); };
  const submitEnquiry = async (event) => {
    event.preventDefault();
    if (enquiryBusyRef.current) return;
    setEnquiryError('');
    if (enquiryType === 'room') {
      if (!checkIn || !checkOut) { setEnquiryError('Choose both check-in and check-out dates to request a reservation.'); return; }
      if (checkIn < localDate()) { setEnquiryError('Check-in cannot be in the past.'); return; }
      if (checkOut <= checkIn) { setEnquiryError('Check-out must be at least one night after check-in.'); return; }
      if (Number(roomCount) < 1 || Number(roomCount) > 5) { setEnquiryError('Choose between 1 and 5 rooms.'); return; }
      if (!Number.isInteger(Number(guests)) || Number(guests) < 2 || Number(guests) > 20) { setEnquiryError('Choose between 2 and 20 guests per room.'); return; }
    }
    const requestMessage = enquiryType === 'room'
      ? [
          'RESERVATION REQUEST DETAILS',
          `Rooms requested: ${roomCount}`,
          `Guests per room: ${guests}`,
          `Total guests: ${Number(guests) * Number(roomCount)}`, 
          `Length of stay: ${stayNights} night(s)`,
          selectedBookingRoom ? `Room preference: ${selectedBookingRoom.name}` : 'Room preference: Any available room',
          selectedBookingRoom ? `Indicative rate: ${money(selectedRoomRate)} per room / night` : null,
          estimatedStayTotal ? `Indicative stay estimate: ${money(estimatedStayTotal)}` : null,
          enquiryMessage.trim() ? `Guest notes: ${enquiryMessage.trim()}` : null
        ].filter(Boolean).join('\n')
      : enquiryMessage.trim();
    enquiryBusyRef.current = true;
    setEnquiryBusy(true);
    try {
      const response = await fetch(import.meta.env.VITE_SUPABASE_URL + '/functions/v1/guest-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
        body: JSON.stringify({ enquiry_type: enquiryType, contact_name: contactName, phone: contactPhone, email: contactEmail, check_in: enquiryType === 'room' ? checkIn || null : null, check_out: enquiryType === 'room' ? checkOut || null : null, guest_count: enquiryType === 'room' ? (Number(guests) || 2) * Number(roomCount) : null, room_type: enquiryRoom || null, venue: enquiryVenue || null, message: requestMessage, website: websiteTrap })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'We could not submit your enquiry. Please try again.');
      setEnquiryResult(data);
    } catch (error) { setEnquiryError(error.message || 'Connection problem. Please try again.'); }
    finally { enquiryBusyRef.current = false; setEnquiryBusy(false); }
  };
  const nav = [[t('stay'), '#rooms'], [t('experience'), '#experience'], ['Guest services', '#guest-services'], [t('spaces'), '#spaces'], [t('gallery'), '#gallery'], [t('story'), '#story']];
  const scrollTo = (id) => { const touch = window.matchMedia('(pointer: coarse)').matches; document.querySelector(id)?.scrollIntoView({ behavior: reduceMotion || touch ? 'auto' : 'smooth', block: 'start' }); setMenuOpen(false); };

  return <main data-season={seasonalTheme} data-country={selectedCountry.code}>
    {showLocaleSetup && <div className="locale-setup-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget){setShowLocaleSetup(false);}}}><motion.section className="locale-setup-panel locale-panel-compact" role="dialog" aria-modal="true" aria-labelledby="locale-setup-title" initial={{opacity:0,y:18,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10,scale:.98}} transition={{duration:.32,ease:[.19,1,.22,1]}}>
      <div className="locale-setup-topline"><span className="locale-setup-kicker">ARYHILLS · PREFERENCES</span><button type="button" className="locale-panel-close" onClick={()=>setShowLocaleSetup(false)} aria-label="Close preferences"><X size={18}/></button></div>
      <h2 id="locale-setup-title">Your stay, <em>your way.</em></h2>
      <p>Choose your country and the language you want to use across Aryhills.</p>
      <div className="locale-compact-grid">
       <section className="locale-compact-section"><label htmlFor="locale-country-search">Country</label><input id="locale-country-search" type="search" value={countrySearch} onChange={event=>setCountrySearch(event.target.value)} placeholder="Search countries"/><div className="locale-compact-list" role="listbox" aria-label="Choose country">{countries.filter(item=>(item.name+' '+item.code).toLowerCase().includes(countrySearch.toLowerCase())).map(item=><button type="button" role="option" aria-selected={countryCode===item.code} className={countryCode===item.code?'is-selected':''} key={item.code} onClick={()=>{previewCountry(item.code);const nextCountry=countries.find(country=>country.code===item.code);const preferred=languages.find(language=>language.code===nextCountry?.defaultLanguage)||languages.find(language=>language.code==='en');if(preferred)setCode(preferred.code);try{localStorage.setItem('aryhills-country',item.code)}catch{} }}><span>{countryName(item)}</span><small>{item.code}</small></button>)}</div></section>
       <section className="locale-compact-section"><label htmlFor="locale-language-search">Language</label><input id="locale-language-search" type="search" value={languageSearch} onChange={event=>setLanguageSearch(event.target.value)} placeholder="Search languages"/><div className="locale-compact-list locale-compact-languages" role="listbox" aria-label="Choose language">{languages.filter(item=>selectedCountry.languages.includes(item.code)&&(item.native+' '+item.code).toLowerCase().includes(languageSearch.toLowerCase())).map(item=><button type="button" role="option" aria-selected={code===item.code} className={code===item.code?'is-selected':''} key={item.code} onClick={()=>{setCode(item.code);}}><span>{item.native}</span><small>{item.code.toUpperCase()}</small></button>)}</div></section>
      </div>
      <div className="locale-compact-summary"><span>{countryName(selectedCountry)}</span><span>{currentLanguage.native}</span><strong>{selectedCountry.currency}</strong></div>
      <button className="locale-continue" type="button" onClick={()=>{saveCountry(countryCode);setShowLocaleSetup(false);setCountrySearch('');setLanguageSearch('');}}>Apply preferences <ArrowUpRight size={16}/></button>
    </motion.section></div>}
    <a className="skip-link" href="#main-content">Skip to content</a>
    <motion.div className="scroll-progress" style={{ scaleX: pageProgress }} aria-hidden="true" />
    <div className="announcement"><span>ILESA, OSUN STATE</span><span className="announcement-line" /><span>A HILLTOP RETREAT ABOVE THE EVERYDAY</span><a href="tel:+2348050303270">+234 805 030 3270 <ArrowUpRight size={12}/></a></div>
    <header className="nav-wrap nav-redesign">
      <a className="wordmark" href="#" aria-label="Aryhills Hotel & Towers home">
        <span className={`wordmark-symbol seasonal-mark seasonal-mark-${seasonalTheme}`}><span className="wordmark-initial">A</span>{seasonalTheme === 'christmas' && <span className="seasonal-hat" aria-hidden="true"><i/><b/></span>}</span>
        <span className="wordmark-copy">ARYHILLS<small>HOTEL & TOWERS</small></span>
      </a>
      <nav className="primary-nav" aria-label="Main navigation">
        {nav.map(([label, id]) => <button key={id} onClick={() => scrollTo(id)}>{label}</button>)}
      </nav>
      <div className="nav-actions">
        <button className="nav-locale-button" type="button" onClick={() => setShowLocaleSetup(true)} aria-label="Change country and language"><MapPin size={14}/><span>{currentLanguage.code.toUpperCase()}</span><ChevronDown size={13}/></button>
        <button className="nav-book" onClick={() => scrollTo('#booking')}>{t('reserve')} <ArrowUpRight size={15}/></button>
      </div>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="mobile-navigation">{menuOpen ? <X size={19}/> : <Menu size={19}/>}</button>
    </header>
    <AnimatePresence>
      {menuOpen && <motion.button type="button" className="nav-menu-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.2}} />}
    </AnimatePresence>
    <AnimatePresence>
      {menuOpen && <motion.nav className="mobile-menu nav-mobile-panel" id="mobile-navigation" aria-label="Mobile navigation" initial={{opacity:0,y:-12,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-8,scale:.98}} transition={{duration:.24,ease:[.19,1,.22,1]}}>
        <div className="mobile-menu-heading"><span>EXPLORE ARYHILLS</span><span>ILESA · NIGERIA</span></div>
        {nav.map(([label,id]) => <button key={id} onClick={() => scrollTo(id)}><span>{label}</span><ArrowUpRight size={15}/></button>)}
        <button className="mobile-menu-reserve" onClick={() => scrollTo('#booking')}>Reserve a stay <ArrowUpRight size={17}/></button>
        <div className="mobile-menu-contact"><span>Need assistance?</span><a href="tel:+2348050303270">+234 805 030 3270</a></div>
      </motion.nav>}
    </AnimatePresence>

    <section className="hero hero-redesign" id="main-content" tabIndex="-1" ref={heroRef}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={heroSlideIndex} className="hero-image" role="img" aria-label={heroSlides[heroSlideIndex].title}
          style={{ y: heroParallax, scale: heroScale, backgroundImage: `url("${heroSlides[heroSlideIndex].image}")` }}
          initial={{ opacity: 0, scale: 1.035 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.1 }, scale: { duration: 7, ease: "linear" } }} />
      </AnimatePresence>
      <div className="hero-shade" />
      <div className="hero-topline">
        <span className="hero-location"><MapPin size={13}/> ILESA, OSUN STATE · NIGERIA</span>
        <span className="hero-edition">A MORE PERSONAL KIND OF HOSPITALITY</span>
      </div>
      <div className="hero-copy">
        <motion.div className="eyebrow light" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}><span /> YOUR PLACE ABOVE THE EVERYDAY</motion.div>
        <motion.h1 initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: .16, delayChildren: .36 } } }}>
          <motion.span className="hero-title-line" variants={{ hidden: { opacity: 0, y: 34, clipPath: 'inset(0 0 100% 0)' }, visible: { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', transition: { duration: 1.05, ease: [.19, 1, .22, 1] } } }}>A little further</motion.span>
          <motion.em className="hero-title-line" variants={{ hidden: { opacity: 0, y: 34, clipPath: 'inset(0 0 100% 0)' }, visible: { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', transition: { duration: 1.15, ease: [.19, 1, .22, 1] } } }}>from the ordinary.</motion.em>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .68, duration: .8 }}>Come up for a slower morning, a thoughtful stay and the kind of welcome that makes you feel right at home.</motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .82, duration: .8 }}>
          <button className="hero-primary" onClick={() => scrollTo('#booking')}>Plan your stay <ArrowUpRight size={16}/></button>
          <button className="hero-secondary" onClick={() => scrollTo('#rooms')}>Discover the rooms <ArrowDown size={15}/></button>
        </motion.div>
      </div>

      <div className="hero-bottomline">
        <span><i/> MADE FOR THE MOMENTS THAT MATTER</span>
        <div className="hero-slide-controls" aria-label="Choose a hotel scene">
          <span>{String(heroSlideIndex + 1).padStart(2,'0')} / {String(heroSlides.length).padStart(2,'0')}</span>
          {heroSlides.map((slide,index)=><button key={slide.title} type="button" className={index===heroSlideIndex?'active':''} onClick={()=>setHeroSlideIndex(index)} aria-label={`Show ${slide.title}`} aria-pressed={index===heroSlideIndex}/>)}
        </div>
      </div>
    </section>

    <AmenitiesStrip />
    <BookingTrustStrip />

    <motion.section className="booking-shell booking-command" id="booking" initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.16 }} transition={{ duration: 0.9, ease: [.19, 1, .22, 1] }}>
      <div className="booking-command-intro"><span className="eyebrow"><span/> THE RESERVATION DESK</span><h2>Make room for<br/><em>something good.</em></h2><p>Tell us when you’re coming. We’ll help you find the right space and make the next step clear.</p><span className="booking-trust"><Check size={14}/> Direct reservations · Hotel-confirmed rates</span></div>
      <div className="booking-command-form">
        <div className="booking-fields">
          <BrandedDatePicker label="ARRIVAL" min={localDate()} value={checkIn} onChange={value=>{setCheckIn(value);if(checkOut&&value&&checkOut<=value)setCheckOut('');}}/>
          <BrandedDatePicker label="DEPARTURE" min={checkIn || localDate()} value={checkOut} onChange={setCheckOut}/>
          <div className="guest-picker">
            <span className="guest-picker-label">GUESTS PER ROOM</span>
            <button className="guest-picker-trigger" type="button" aria-haspopup="listbox" aria-expanded={guestPickerOpen} onClick={() => setGuestPickerOpen(open => !open)}>
              <Users size={16}/><span>{guests} guests</span><ChevronDown size={14} className={guestPickerOpen?'is-open':''}/>
            </button>
            {guestPickerOpen && createPortal(
              <motion.div className="guest-picker-overlay" role="presentation" onClick={()=>setGuestPickerOpen(false)} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.16}}>
                <motion.div className="guest-picker-popover" role="listbox" aria-label="Choose number of guests" onClick={event=>event.stopPropagation()} initial={{opacity:0,y:12,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8,scale:.98}} transition={{duration:.18}}>
                  <div className="guest-picker-heading"><strong>Guests per room</strong><small>Choose 2–6 guests per room. Final occupancy is subject to hotel confirmation.</small></div>
                  {Array.from({length:5},(_,i)=>String(i+2)).map(option=><button key={option} type="button" role="option" aria-selected={Number(guests)===Number(option)} className={Number(guests)===Number(option)?'is-selected':''} onClick={()=>{setGuests(option);setGuestPickerOpen(false);}}>
                    <span className="guest-option-icon"><Users size={15}/></span><span>{option} {Number(option)===1?'guest':'guests'}</span>{Number(guests)===Number(option)&&<Check size={15}/>}
                  </button>)}
                </motion.div>
              </motion.div>,
              document.body
            )}
          </div>
          <div className="booking-actions"><button className="booking-submit" onClick={() => scrollTo('#guest-services')}>Explore availability <ArrowUpRight size={16}/></button><a className="booking-track-link" href="#track-request">Track your request <ArrowUpRight size={14}/></a></div>
        </div>
        <p className="booking-response-note">Response time varies by enquiry. Our team will review your request and contact you directly with availability and next steps. A request is not a confirmed reservation.</p><div className="booking-command-foot" aria-label="Reservation steps"><span><b>01</b> REQUEST</span><span><b>02</b> HOTEL CONFIRMATION</span><span><b>03</b> SECURE PAYMENT</span></div>
      </div>
    </motion.section>

    <section className="intro section-pad" id="story">
      <Reveal><div className="eyebrow"><span/> THE ART OF ARRIVING</div><h2>A little above<br/><em>the everyday.</em></h2></Reveal>
      <Reveal delay={.15}><div className="intro-aside"><p>Set on a quiet hilltop on Kajola Street, Aryhills is a modern boutique hotel shaped around the things that matter: a comfortable room, a warm welcome and the freedom to slow down.</p><button className="text-link" onClick={() => scrollTo('#experience')}>The Aryhills experience <ArrowUpRight size={15}/></button></div></Reveal>
      <motion.div className="intro-photo" initial={{ opacity: 0, y: 38, scale: .985 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: .18 }} transition={{ duration: 1.05, ease: [.19, 1, .22, 1] }}><img src="https://aryhills.com/__l5e/assets-v1/7783ecc4-c6ae-47aa-90df-c11fdd5dc4e0/aryhills-common-area-02.jpg" alt="Warm, contemporary hotel lounge" loading="lazy" decoding="async"/><div className="photo-stamp">A PLACE<br/>TO EXHALE</div><span className="intro-photo-index">ARYHILLS · ILESA, NIGERIA <i/> A DIFFERENT PACE OF STAY</span></motion.div>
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

    <Suspense fallback={null}><ExploreSection /></Suspense>

    <section className="rooms section-pad" id="rooms">
      <Reveal><div className="section-heading"><div><div className="eyebrow"><span/> STAY A LITTLE LONGER</div><h2>Spaces to call<br/><em>your own.</em></h2></div><button className="text-link" onClick={() => scrollTo('#booking')}>{t('explore')} <ArrowUpRight size={15}/></button></div></Reveal>
      <div className="room-grid">{rooms.map((room, i) => <Reveal key={room.name} delay={Math.min(i * .045, .27)} className="room-card"><button className="room-card-open" type="button" onClick={() => setSelectedRoom(room)} aria-label={`View details for ${room.name}`}><div className="room-image"><img src={room.image} alt={room.name} loading="lazy" decoding="async"/><span className="room-count">{String(i + 1).padStart(2, '0')} / {String(rooms.length).padStart(2, '0')}</span><span className="room-view-label">VIEW ROOM <ArrowUpRight size={14}/></span></div><div className="room-meta"><span>{room.tier}</span><span>{room.size}</span></div><h3>{room.name}</h3><p>{room.detail}</p><div className="room-price"><strong>{money(amountFromPrice(room.price))}</strong><span> / night</span></div></button><button className="room-enquire-link" type="button" onClick={() => openEnquiry('room', room.name)}>Enquire about this room <ArrowUpRight size={14}/></button></Reveal>)}</div>
      <p className="rate-note">Rates are indicative and subject to confirmation by the hotel. Breakfast inclusions vary by room; please confirm when booking. Pay at the hotel.</p>
    </section>

    <Suspense fallback={<section className="gallery-section section-pad" id="gallery"><div className="eyebrow"><span/> A LOOK INSIDE ARYHILLS</div><h2>Spaces worth<br/><em>remembering.</em></h2></section>}><GallerySection /></Suspense>
    <section className="interlude"><img src="https://aryhills.com/images/hotel/cards/aryhills-pool-01-card.jpg" alt="Aryhills swimming pool and grounds" loading="lazy" decoding="async"/><div className="interlude-overlay"/><Reveal className="interlude-copy"><div className="eyebrow light"><span/> THE SLOWER HOURS</div><h2>Stay for the<br/><em>feeling.</em></h2><p>Come down for breakfast. Spend the afternoon by the water. Let the evening take its time.</p><button className="text-link light-link" onClick={() => scrollTo('#booking')}>Plan your escape <ArrowUpRight size={15}/></button></Reveal></section>

    <section className="spaces section-pad" id="spaces">
      <Reveal><div className="section-heading"><div><div className="eyebrow"><span/> MADE FOR MOMENTS</div><h2>Gather well.<br/><em>Celebrate fully.</em></h2></div><p>From meaningful meetings to celebrations worth remembering, find a space that brings people together.</p></div></Reveal>
      <div className="venue-showcase">{venues.map((venue, i) => <Reveal key={venue.title} delay={i * .08} className={`venue-card venue-card-${i + 1}`}><div className="venue-card-image"><img src={venue.image} alt={venue.title + ' at Aryhills'} loading="lazy" decoding="async"/><span className="venue-card-index">0{i + 1} / 05</span><span className="venue-card-label">{venue.label}</span><span className="venue-card-image-shade"/></div><div className="venue-card-copy"><div className="venue-card-topline"><span>{venue.type}</span><strong>FROM {money(amountFromPrice(venue.price))}</strong></div><h3>{venue.title}</h3><p>{venue.detail}</p><div className="venue-card-bottom"><span>{venue.note}</span><button type="button" onClick={() => openEnquiry('event', '', venue.title)}>Enquire about this space <ArrowUpRight size={15}/></button></div></div></Reveal>)}</div>
    </section>

    <Suspense fallback={null}><GuestExperienceHub initialCheckIn={checkIn} initialCheckOut={checkOut} onEnquire={({subject,kind="general",message=""})=>openEnquiry(kind,"",subject,message)} onBook={({checkIn:arrival,checkOut:departure,roomType})=>{setCheckIn(arrival);setCheckOut(departure);openEnquiry("room",roomType);}} /></Suspense>
    <Suspense fallback={null}><BookingConcierge money={money} onEnquire={({subject,kind='general',message=''})=>openEnquiry(kind,'',subject,message)} onBook={async ({checkIn:arrival,checkOut:departure,roomType,guests:guestCount,roomCount:requestedRooms,roomIds:requestedRoomIds=[],roomNumbers:requestedRoomNumbers=[],message,contactName:name,contactPhone:phone,contactEmail:email})=>{const base=(import.meta.env.VITE_SUPABASE_URL||'').replace(/\/+$/,'');const anonKey=import.meta.env.VITE_SUPABASE_ANON_KEY;if(!base||!anonKey)throw new Error('The reservation service is not configured for this website preview.');let response;try{response=await fetch(base+'/functions/v1/guest-enquiry',{method:'POST',headers:{'Content-Type':'application/json',apikey:anonKey},body:JSON.stringify({enquiry_type:'room',source:'ari_assist',contact_name:name,phone,email,check_in:arrival,check_out:departure,guest_count:guestCount,room_type:roomType,venue:null,message:'Rooms requested: '+requestedRooms+'\nRequested physical room numbers: '+(requestedRoomNumbers.join(', ')||'Not assigned')+'\nRequested physical room IDs: '+(requestedRoomIds.join(', ')||'Not supplied')+'\n'+message,website:''})});}catch{throw new Error('Ari could not connect to the hotel reservation service. Please check your connection and try again.');}let data;try{data=await response.json();}catch{throw new Error('The reservation service returned an unreadable response. Please try again.');}if(!response.ok)throw new Error(data.error||'We could not submit your reservation request.');return data;}} /></Suspense>

    <section className="final-cta"><div className="cta-orb"/><Reveal><div className="eyebrow light"><span/> YOUR PLACE ON THE HILL</div><h2>Whenever you're<br/><em>ready to unwind.</em></h2><p>We'll take care of the welcome. You take care of the moment.</p><button className="cta-button" onClick={() => scrollTo('#booking')}>Make a reservation <ArrowUpRight size={16}/></button></Reveal></section>


    {selectedRoom && <div className="room-detail-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedRoom(null); }}>
      <section className="room-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="room-detail-title" aria-describedby="room-detail-description">
        <button className="room-detail-close" type="button" aria-label="Close room details" onClick={() => setSelectedRoom(null)}><X size={20}/></button>
        <div className="room-detail-image"><img src={selectedRoom.image} alt={selectedRoom.name}/><span>{selectedRoom.tier}</span></div>
        <div className="room-detail-copy">
          <div className="eyebrow"><span/> YOUR SPACE AT ARYHILLS</div>
          <h2 id="room-detail-title">{selectedRoom.name}</h2>
          <p id="room-detail-description">{selectedRoom.detail}</p>
          <div className="room-detail-facts"><span><BedDouble size={16}/>{selectedRoom.size}</span><span><Check size={16}/>Amenities confirmed by the hotel</span><span><Waves size={16}/>Ask about available facilities</span></div>
          <div className="room-detail-rate"><div><strong>{money(amountFromPrice(selectedRoom.price))}</strong><small>Indicative rate / night</small></div><button className="booking-submit" onClick={() => { const roomName = selectedRoom.name; setSelectedRoom(null); openEnquiry('room', roomName); }}>Enquire about this room <ArrowUpRight size={16}/></button></div>
          <small className="room-detail-disclaimer">Rates and availability are confirmed directly by the Aryhills team. This enquiry does not confirm a reservation.</small>
        </div>
      </section>
    </div>}
    {enquiryOpen && <div className="enquiry-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !enquiryBusy) setEnquiryOpen(false); }}>
      <section className="enquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="enquiry-title" aria-describedby="enquiry-description">
        <button className="enquiry-close" type="button" aria-label="Close enquiry form" disabled={enquiryBusy} onClick={() => setEnquiryOpen(false)}>×</button>
        {!enquiryResult ? <>
          <div className="eyebrow"><span/> A NOTE TO ARYHILLS</div>
          <h2 id="enquiry-title">{enquiryType === 'event' ? 'Plan something memorable.' : 'Let’s plan your stay.'}</h2>
          <p className="enquiry-intro" id="enquiry-description">Share a few details and our team will get back to you to confirm availability, current rates and next steps. This is an enquiry, not a confirmed booking.</p>
          {enquiryVenue && <div className="enquiry-selected">SPACE OF INTEREST <strong>{enquiryVenue}</strong></div>}
          <form className="enquiry-form" onSubmit={submitEnquiry} aria-busy={enquiryBusy}>
            <label>{t('name')}<input required minLength="2" maxLength="120" autoComplete="name" value={contactName} onChange={e=>setContactName(e.target.value)} placeholder="Full name"/></label>
            <div className="enquiry-form-row">
              <label>{t('phone')}<input required type="tel" autoComplete="tel" value={contactPhone} onChange={e=>setContactPhone(e.target.value)} placeholder="+234…"/></label>
              <label>{t('email')}<input type="email" autoComplete="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} placeholder="Optional"/></label>
            </div>
            {enquiryType === 'room' && <>
              <label>Room preference<select value={enquiryRoom} onChange={e=>setEnquiryRoom(e.target.value)}><option value="">Any available room</option>{rooms.map(room=><option key={room.name} value={room.name}>{room.name} · {money(amountFromPrice(room.price))}/night</option>)}</select></label>
              <div className="enquiry-form-row">
                <label>Guests per room<select value={guests} onChange={e=>setGuests(e.target.value)}>{Array.from({length:5},(_,i)=>String(i+2)).map(value=><option key={value} value={value}>{value} guests</option>)}</select></label>
                <label>Rooms<select value={roomCount} onChange={e=>setRoomCount(e.target.value)}>{[1,2,3,4,5].map(value=><option key={value} value={value}>{value} {value===1?'room':'rooms'}</option>)}</select></label>
              </div>
              <div className="enquiry-form-row">
                <BrandedDatePicker label="Check-in" value={checkIn} min={localDate()} onChange={value=>{setCheckIn(value);if(checkOut&&value&&checkOut<=value)setCheckOut('');}}/>
                <BrandedDatePicker label="Check-out" value={checkOut} min={checkIn || localDate()} onChange={setCheckOut}/>
              </div>
              <div className="booking-estimate" aria-live="polite">
                {estimatedStayTotal > 0 ? <><span>INDICATIVE STAY ESTIMATE · {stayNights} {stayNights===1?'NIGHT':'NIGHTS'}</span><strong>{money(estimatedStayTotal)}</strong><small>{roomCount} {Number(roomCount)===1?'room':'rooms'} × {stayNights} nights × {money(selectedRoomRate)} per night. Final rates and availability are confirmed by the hotel.</small></> : <><span>YOUR STAY SUMMARY</span><strong>Choose dates and a room to see an estimate.</strong><small>Prefer flexibility? Leave the room preference as “Any available room”. The hotel will confirm the best available option and current rate.</small></>}
              </div>
            </>}
            <label>{enquiryType === 'event' ? 'Event details' : 'Anything else we should know?'}<textarea rows="3" maxLength="1600" value={enquiryMessage} onChange={e=>setEnquiryMessage(e.target.value)} placeholder={enquiryType === 'event' ? 'Date, number of attendees and the kind of event…' : 'Arrival time, room preferences or special requests…'}/></label>
            <label className="enquiry-honeypot" aria-hidden="true">Website<input tabIndex="-1" autoComplete="off" value={websiteTrap} onChange={e=>setWebsiteTrap(e.target.value)}/></label>
            {enquiryError && <p className="enquiry-error" role="alert">{enquiryError}</p>}
            <button className="enquiry-submit" type="submit" disabled={enquiryBusy}>{enquiryBusy ? <><span className="ary-inline-spinner" aria-hidden="true"/>{t('sending')}</> : t('send')} <ArrowUpRight size={16}/></button>
          </form>
        </> : <div className="enquiry-success" role="status" aria-live="polite"><div className="enquiry-success-mark" aria-hidden="true"><Check/></div><div className="eyebrow"><span/> {enquiryType === 'room' ? 'RESERVATION REQUEST RECEIVED' : 'ENQUIRY RECEIVED'}</div><h2 id="enquiry-title">{enquiryType === 'room' ? 'Your stay request is with our team.' : 'Thank you. We’ll be in touch.'}</h2><p>{enquiryResult.message}</p>{enquiryType === 'room' ? <ReservationTicket reference={enquiryResult.reference} booking={{name:contactName,phone:contactPhone,email:contactEmail,room:enquiryRoom||'Any available room',checkIn,checkOut,guests:`${guests} per room · ${Number(guests)*Number(roomCount)} total`,rooms:roomCount}}/> : <div className="enquiry-reference">REQUEST REFERENCE <strong>{enquiryResult.reference}</strong></div>}<button className="enquiry-submit" onClick={()=>setEnquiryOpen(false)}>Close</button></div>}
      </section>
    </div>}
    <FAQSection />

    <footer><div className="footer-main"><a className="wordmark footer-mark" href="#"><span className="wordmark-symbol">A</span><span>ARYHILLS<small>HOTEL & TOWERS</small></span></a><p>A quieter kind of hotel.<br/>Perched above it all in Ilesa.</p><div className="footer-contact"><span>FIND US</span><p>Kajola Street, Ilesa,<br/>Osun State, Nigeria</p><a href="tel:+2348050303270">+234 805 030 3270 <ArrowUpRight size={13}/></a></div><div className="footer-links"><span>EXPLORE</span>{nav.map(([label,id]) => <button key={id} onClick={() => scrollTo(id)}>{label}</button>)}</div><div className="footer-preferences"><div className="footer-preferences-heading"><span>YOUR PREFERENCES</span><small>Make Aryhills feel like home</small></div><div className="footer-select-label"><span>Country</span><button type="button" className="footer-preference-trigger" onClick={()=>setShowLocaleSetup(true)} aria-label="Change country"><span>{countryName(selectedCountry)}</span><ChevronDown size={14}/></button></div><div className="footer-language"><span>Language</span><button type="button" className="footer-preference-trigger" onClick={()=>setShowLocaleSetup(true)} aria-label="Change language"><span>{currentLanguage.native}</span><ChevronDown size={14}/></button></div><div className="footer-currency"><span>DISPLAY CURRENCY</span><strong>{selectedCountry.currency}</strong></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Aryhills Hotel & Towers</span><span>MADE FOR THE ART OF ARRIVING.</span><a href="https://aryhills.com/policies">Hotel policies <ArrowUpRight size={12}/></a></div></footer>
  </main>;
}