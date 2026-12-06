import { useMemo, useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Check, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useLanguage, languages } from '../i18n.js';
import { ariIntent, ariText, ariCount, detectAriLanguage, ariLanguages } from '../ari-assist-i18n.js';
import BrandedDatePicker from './BrandedDatePicker.jsx';
import ReservationTicket from './ReservationTicket.jsx';

const endpoint = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/guest-portal';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
const roomCatalog = [
  ['Standard Room',32750,'https://aryhills.com/images/hotel/cards/aryhills-standard-room-01-card.jpg','Rooms & suites','A calm classic room with natural light, breakfast for one and pool access.','Queen bed · up to 2 adults · 26 m²',2],
  ['Classic Deluxe Room',37250,'https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-01-card.jpg','Rooms & suites','A more spacious classic room with considered finishes and breakfast included.','Queen bed · up to 2 adults · 18 m²',2],
  ['Classic Executive Room',41500,'https://aryhills.com/images/hotel/cards/aryhills-executive-room-01-card.jpg','Rooms & suites','An executive room with a dedicated desk area for work and longer stays.','King bed · up to 2 adults · 34 m²',2],
  ['Classic Private Suite',57500,'https://aryhills.com/images/hotel/cards/aryhills-private-suite-01-card.jpg','Rooms & suites','A private suite with a separate sitting area for relaxing between plans.','King bed · up to 2 adults',2],
  ['Luxury Executive',65000,'https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-01-card.jpg','Rooms & suites','The entry to the Luxury collection, with elevated finishes and softer lighting.','King bed · up to 2 adults',2],
  ['Luxury Royal Executive',70000,'https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-01-card.jpg','Rooms & suites','A more generous executive room with added floor and wardrobe space.','King bed · up to 2 adults',2],
  ['Luxury Apartment',90000,'https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-01-card.jpg','Tower apartments','A one-bedroom apartment with kitchen items available on request.','King bed · up to 2 adults',2],
  ['Luxury Private Suite',120000,'https://aryhills.com/images/hotel/cards/aryhills-luxury-private-suite-01-card.jpg','Rooms & suites','A private luxury suite with a separate sitting area.','King bed · up to 2 adults',2],
  ['Luxury Ambassadorial Suite',130000,'https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-01-card.jpg','Rooms & suites','The flagship Luxury suite, with the collection’s most generous layout.','King bed · up to 2 adults · 38 m²',2],
  ['Exclusive Deluxe Room',55000,'https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-01-card.jpg','Rooms & suites','A deluxe room in the Exclusive collection with premium finishes.','King bed · up to 2 adults',2],
  ['Tower Studio Apartment',43500,'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-01-card.jpg','Tower apartments','A self-contained studio in Aryhills Tower, with pool access at the main hotel.','Queen bed · occupancy to be confirmed'],
  ['Tower Two-Bedroom · Mini Lounge',90000,'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-03-card.jpg','Tower apartments','A two-bedroom apartment with a mini lounge, suited to family-style stays.','2 queen beds · occupancy to be confirmed'],
  ['Tower Two-Bedroom · Living Room',110000,'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-05-card.jpg','Tower apartments','A two-bedroom apartment with a full living room for longer stays.','2 queen beds · occupancy to be confirmed']
];
const knowledge = [
  {keys:['check in','check-in','arrival time','check out','check-out','departure time'],a:'Check-in begins at 1:00 PM and check-out is by 12:00 PM. Early check-in is subject to availability.'},
  {keys:['breakfast','morning meal'],a:'Complimentary breakfast for one guest is included with most rooms. Breakfast is served from 7:00 AM to 10:30 AM; exact inclusions are confirmed with your reservation.'},
  {keys:['how many rooms','number of rooms','room types','types of room','what rooms','show rooms','room options'],a:'Aryhills publishes 13 room and apartment categories across Classic, Luxury, Exclusive and Tower collections. To see which options are available, I need your arrival and departure dates and how many rooms you need.'},
  {keys:['room number','physical room','room 1','room 2','room 10'],a:'The published hotel catalogue lists room categories and rates, not the hotel’s complete physical room-number inventory. I can check date-specific room numbers only when the hotel’s live inventory is configured; otherwise the reservations team must confirm them.'},
  {keys:['presidential suite','president suite'],a:'Aryhills does not currently list a room named Presidential Suite. Its flagship published option is the Luxury Ambassadorial Suite, from ₦130,000 per night, subject to confirmation.'},
  {keys:['room occupancy','how many people','how many can stay','capacity of room','room size','bed type'],a:'Most listed Classic and Luxury rooms are shown for up to two adults, with queen or king beds depending on the category. Tower apartment occupancy must be confirmed directly with the hotel. Tell me which room you are considering and I can share its published details.'},
  {keys:['children','child','kids','baby','infant'],a:'Standard room listings show occupancy for up to two adults and no child allocation on the published room details. Please tell reservations the ages and number of children so the team can confirm a suitable room and occupancy.'},
  {keys:['extra bed','additional bed','cot','crib'],a:'I do not have a verified extra-bed or cot policy. I can pass the request to the reservations team for confirmation.'},
  {keys:['late checkout','late check-out','early checkin','early check-in'],a:'Check-in begins at 1:00 PM and check-out is by 12:00 PM. Early check-in is subject to availability. Please ask the hotel team to confirm late check-out.'},
  {keys:['bar','drinks','lounge'],a:'Aryhills lists a lounge and bar for guests, described as a relaxed place to unwind in the evening. Please contact the team for current opening hours and menu prices.'},
  {keys:['laundry','washing','dry cleaning'],a:'I do not have a verified laundry-service schedule or price list. I can pass your question to the hotel team.'},
  {keys:['pet','pets','animal'],a:'I do not have a verified pet policy. Please contact the hotel team before travelling with an animal.'},
  {keys:['airport','transport','pickup','pick up','shuttle','taxi'],a:'I do not have a verified airport-transfer or shuttle schedule. The hotel team can confirm transport options if you share your arrival details.'},
  {keys:['accessibility','wheelchair','accessible','mobility'],a:'I do not have verified accessibility details for each room or public area. Please tell the reservations team what access support you need before confirming a stay.'},
  {keys:['deposit','hold a room','hold the room','guarantee','confirmed booking'],a:'Submitting a website or Ari Assist enquiry does not hold a room or confirm a reservation. The hotel team must review availability, confirm the final rate and agree payment arrangements with you.'},
  {keys:['cancel','cancellation','change booking','modify booking','amendment'],a:'Please contact the hotel to cancel or change a reservation. Amendments and reconfirmations should be completed at least one week before arrival.'},
  {keys:['pay','payment','transfer','pos','cash','account number','online payment'],a:'Aryhills does not collect payment online. Payment may be made by bank transfer, POS or cash, at the hotel or as arranged directly with staff. The reservations team provides verified transfer instructions when applicable. Never send money to account details from an unverified message.'},
  {keys:['pool','swimming'],a:'The swimming pool is available to guests from 7:00 AM to 7:00 PM.'},
  {keys:['restaurant','food','dining','menu','eat'],a:'The restaurant serves Nigerian and continental dishes. Room service is available on request. I do not have a verified current menu or dish prices, so the hotel team will confirm those.'},
  {keys:['wifi','wi-fi','internet'],a:'Yes. Aryhills lists Wi-Fi throughout the property.'},
  {keys:['parking','car park','vehicle'],a:'I do not have a verified parking policy published for Aryhills. I can pass your parking question to the reservations team.'},
  {keys:['kitchen','cook','cooking','microwave','blender','pots','frying pan'],a:'Kitchen items can be requested from reception for the Luxury Apartment and Tower apartments, subject to availability. The published list includes a blender, pots, cooking utensils, frying pan, microwave, plates and bowls. Please confirm the items with reception before arrival.'},
  {keys:['gym','fitness centre','fitness center','spa','massage'],a:'I do not have a verified gym, spa or massage service listed in the hotel’s published facilities. I can pass your question to the hotel team.'},
  {keys:['damage charge','damages','lost towel','lost bedsheet','broken glass'],a:'Aryhills publishes replacement charges for damaged or missing items. Examples include ₦35,000 for a bedsheet or pillowcase, ₦25,000 for a bathroom towel, ₦5,000 for a glass cup and ₦30,000 for a duvet cover. Please refer to the hotel policies or ask the team for the full list.'},
  {keys:['room service','deliver to room'],a:'Room service is available on request. The published room service charge is ₦1,000, in addition to the food order.'},
  {keys:['smoking','smoke'],a:'All guest rooms are non-smoking. Smoking in a guestroom attracts a ₦25,000 cleaning penalty.'},
  {keys:['outside food','outside drink','corkage','bring drinks'],a:'Outside food or drinks brought into the hotel without prior permission may attract a 15% corkage charge.'},
  {keys:['housekeeping','cleaning','clean my room'],a:'Daily housekeeping is listed among Aryhills’ guest services.'},
  {keys:['where','address','location','directions','get there'],a:'Aryhills Hotel & Towers is on Kajola Street, Ilesa, Osun State, Nigeria.'},
  {keys:['facilities','amenities','what do you have','what is available'],a:'Aryhills lists a swimming pool, gardens, restaurant, lounge and bar, Wi-Fi, climate-controlled rooms, daily housekeeping and a boardroom with projector, intercom and Wi-Fi.'},
  {keys:['event','wedding','meeting','conference','boardroom','hall'],a:'Yes. The hotel lists a garden, poolside event space, a 100-guest event hall, restaurant event space and a 20-seat boardroom. I can pass your event date, guest count and event type to the team.'},
  {keys:['key card','lost key','room key'],a:'The published replacement fee for a lost key card is ₦10,000.'}
];
const trackCopy={"en":{"button":"Track a booking","prompt":"I can look up a reservation using its reference and the phone number used when booking.","title":"Find your reservation","hint":"Enter the booking reference and booking phone number.","reference":"Booking reference","referencePlaceholder":"e.g. ARY-XXXXXX","phone":"Booking phone number","phonePlaceholder":"Phone used for the booking","checking":"Checking…","submit":"Find booking","back":"Back to chat","required":"Enter your booking reference and a valid phone number.","failed":"We could not verify those booking details. Check them and try again.","found":"I found your reservation.","room":"Room","arrival":"Check-in","departure":"Check-out","status":"Status"},"es":{"button":"Consultar reserva","prompt":"Puedo consultar tu reserva con la referencia y el teléfono utilizado al reservar.","title":"Encuentra tu reserva","hint":"Introduce la referencia y el teléfono de la reserva.","reference":"Referencia de reserva","referencePlaceholder":"Referencia","phone":"Teléfono de la reserva","phonePlaceholder":"Teléfono utilizado","checking":"Consultando…","submit":"Buscar reserva","back":"Volver al chat","required":"Introduce la referencia y un teléfono válido.","failed":"No pudimos verificar esos datos. Compruébalos e inténtalo de nuevo.","found":"He encontrado tu reserva.","room":"Habitación","arrival":"Entrada","departure":"Salida","status":"Estado"},"fr":{"button":"Suivre une réservation","prompt":"Je peux rechercher votre réservation avec sa référence et le numéro utilisé.","title":"Retrouver votre réservation","hint":"Saisissez la référence et le téléphone de réservation.","reference":"Référence","referencePlaceholder":"Référence de réservation","phone":"Téléphone de réservation","phonePlaceholder":"Téléphone utilisé","checking":"Recherche…","submit":"Rechercher","back":"Retour au chat","required":"Saisissez une référence et un numéro valide.","failed":"Impossible de vérifier ces informations. Réessayez.","found":"Votre réservation a été retrouvée.","room":"Chambre","arrival":"Arrivée","departure":"Départ","status":"Statut"},"ar":{"button":"تتبع الحجز","prompt":"يمكنني البحث عن حجزك باستخدام رقم المرجع ورقم الهاتف المستخدم عند الحجز.","title":"العثور على حجزك","hint":"أدخل رقم مرجع الحجز ورقم الهاتف.","reference":"مرجع الحجز","referencePlaceholder":"مرجع الحجز","phone":"رقم هاتف الحجز","phonePlaceholder":"رقم الهاتف المستخدم","checking":"جارٍ التحقق…","submit":"البحث عن الحجز","back":"العودة إلى المحادثة","required":"أدخل مرجع الحجز ورقم هاتف صالحاً.","failed":"تعذر التحقق من بيانات الحجز. يرجى المحاولة مرة أخرى.","found":"تم العثور على حجزك.","room":"الغرفة","arrival":"تسجيل الوصول","departure":"تسجيل المغادرة","status":"الحالة"},"pt":{"button":"Acompanhar reserva","prompt":"Posso procurar a sua reserva com a referência e o telefone usado.","title":"Encontrar a sua reserva","hint":"Introduza a referência e o telefone da reserva.","reference":"Referência","referencePlaceholder":"Referência","phone":"Telefone da reserva","phonePlaceholder":"Telefone utilizado","checking":"A verificar…","submit":"Procurar reserva","back":"Voltar ao chat","required":"Introduza a referência e um telefone válido.","failed":"Não foi possível verificar os dados. Tente novamente.","found":"Encontrei a sua reserva.","room":"Quarto","arrival":"Entrada","departure":"Saída","status":"Estado"},"de":{"button":"Buchung verfolgen","prompt":"Ich kann Ihre Buchung anhand der Referenz und der Telefonnummer suchen.","title":"Buchung finden","hint":"Geben Sie Buchungsreferenz und Telefonnummer ein.","reference":"Buchungsreferenz","referencePlaceholder":"Referenz","phone":"Buchungstelefon","phonePlaceholder":"Verwendete Telefonnummer","checking":"Wird geprüft…","submit":"Buchung suchen","back":"Zurück zum Chat","required":"Geben Sie Referenz und eine gültige Telefonnummer ein.","failed":"Die Buchungsdaten konnten nicht bestätigt werden. Bitte erneut versuchen.","found":"Ich habe Ihre Buchung gefunden.","room":"Zimmer","arrival":"Anreise","departure":"Abreise","status":"Status"},"yo":{"button":"Tẹ̀lé ìforúkọsílẹ̀","prompt":"Mo lè wá ìforúkọsílẹ̀ rẹ pẹ̀lú nọ́mbà ìtọ́kasí àti fóònù tí o lò.","title":"Wá ìforúkọsílẹ̀ rẹ","hint":"Tẹ nọ́mbà ìtọ́kasí àti fóònù ìforúkọsílẹ̀ síbí.","reference":"Nọ́mbà ìtọ́kasí","referencePlaceholder":"Nọ́mbà ìtọ́kasí","phone":"Fóònù ìforúkọsílẹ̀","phonePlaceholder":"Fóònù tí o lò","checking":"A ń ṣàyẹ̀wò…","submit":"Wá ìforúkọsílẹ̀","back":"Padà sí ìjíròrò","required":"Tẹ nọ́mbà ìtọ́kasí àti fóònù tó pé.","failed":"A kò lè jẹ́rìí sí àwọn àlàyé wọ̀nyí. Gbìyànjú lẹ́ẹ̀kansi.","found":"Mo ti rí ìforúkọsílẹ̀ rẹ.","room":"Yàrá","arrival":"Ọjọ́ dé","departure":"Ọjọ́ kúrò","status":"Ipò"},"ha":{"button":"Bibiyar ajiya","prompt":"Zan iya nemo ajiyarka da lambar tunani da lambar wayar da aka yi amfani da ita.","title":"Nemo ajiyarka","hint":"Shigar da lambar tunani da wayar ajiyar.","reference":"Lambar ajiyar","referencePlaceholder":"Lambar tunani","phone":"Wayar ajiyar","phonePlaceholder":"Wayar da aka yi amfani da ita","checking":"Ana dubawa…","submit":"Nemo ajiya","back":"Komawa hira","required":"Shigar da lambar tunani da ingantacciyar waya.","failed":"Ba mu iya tabbatar da bayanan ba. Sake gwadawa.","found":"Na sami ajiyarka.","room":"Daki","arrival":"Ranar zuwa","departure":"Ranar tashi","status":"Matsayi"},"ig":{"button":"Soro ndoputa","prompt":"Enwere m ike ịchọta ndoputa gị site na nọmba ntụaka na ekwentị e ji mee ya.","title":"Chọta ndoputa gị","hint":"Tinye nọmba ntụaka na ekwentị ndoputa.","reference":"Nọmba ntụaka","referencePlaceholder":"Ntụaka ndoputa","phone":"Ekwentị ndoputa","phonePlaceholder":"Ekwentị e ji mee ndoputa","checking":"A na-enyocha…","submit":"Chọta ndoputa","back":"Laghachi na mkparịta ụka","required":"Tinye ntụaka na nọmba ekwentị ziri ezi.","failed":"Anyị enweghị ike ịchọpụta nkọwa ndị ahụ. Gbalịa ọzọ.","found":"Achọtala m ndoputa gị.","room":"Ụlọ","arrival":"Mbata","departure":"Ọpụpụ","status":"Ọnọdụ"}};
const clean = value => String(value || '').toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9₦\s-]/g,' ').replace(/\s+/g,' ').trim();
const parseCount = text => {
  const words={one:1,a:1,an:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  const match=text.match(/\b(\d{1,2}|one|a|an|two|three|four|five|six|seven|eight|nine|ten)\b/);
  return match ? (Number(match[1]) || words[match[1]]) : null;
};
const formatDate = value => value ? new Intl.DateTimeFormat('en-NG',{day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Lagos'}).format(new Date(value+'T12:00:00')) : '';
const nightsBetween = (start,end) => start&&end&&end>start ? Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000) : 0;

export default function BookingConcierge({onBook,onEnquire,money}){
 const {code:siteLanguage,setCode:setSiteLanguage}=useLanguage();
 const [chatLanguage,setChatLanguage]=useState(ariLanguages.includes(siteLanguage)?siteLanguage:'en');
 useEffect(()=>{const next=ariLanguages.includes(siteLanguage)?siteLanguage:'en';setChatLanguage(next);setMessages([{from:'assistant',text:ariText(next,'welcome')}]);},[siteLanguage]);
 const tr=key=>ariText(chatLanguage,key);
 const [open,setOpen]=useState(false),[step,setStep]=useState('welcome');
 const [checkIn,setCheckIn]=useState(''),[checkOut,setCheckOut]=useState('');
 const [adults,setAdults]=useState('2'),[children,setChildren]=useState('0'),[childAges,setChildAges]=useState('');
 const [roomCount,setRoomCount]=useState('1'),[room,setRoom]=useState(''),[roomSort,setRoomSort]=useState('low');
 const guests=Number(adults)+Number(children);
 const guestLabels={
  en:{adults:'Adults',children:'Children',ages:'Children’s ages (optional)',sortBy:'Sort by price',low:'Lowest first',high:'Highest first',photos:'View photos',choose:'Choose this room',selected:'Selected',perNight:' / night',availableForDates:'room(s) available for your dates',confirmAvailability:'Availability requires hotel confirmation',availableHeading:'Rooms available for your dates',chooseHeading:'Choose a room category',liveNote:'Only categories with enough live inventory are shown.',indicativeNote:'13 published room and apartment categories · indicative rates, subject to hotel confirmation.'},
  es:{adults:'Adultos',children:'Niños',ages:'Edades de los niños (opcional)',sortBy:'Ordenar por precio',low:'Menor precio primero',high:'Mayor precio primero',photos:'Ver fotos',choose:'Elegir esta habitación',selected:'Seleccionada',perNight:' / noche',availableForDates:'habitación(es) disponible(s) para tus fechas',confirmAvailability:'Disponibilidad sujeta a confirmación del hotel',availableHeading:'Habitaciones disponibles para tus fechas',chooseHeading:'Elige una categoría',liveNote:'Solo se muestran categorías con inventario suficiente.',indicativeNote:'13 categorías publicadas · tarifas orientativas, sujetas a confirmación.'},
  fr:{adults:'Adultes',children:'Enfants',ages:'Âges des enfants (facultatif)',sortBy:'Trier par prix',low:'Prix croissant',high:'Prix décroissant',photos:'Voir les photos',choose:'Choisir cette chambre',selected:'Sélectionnée',perNight:' / nuit',availableForDates:'chambre(s) disponible(s) à ces dates',confirmAvailability:'Disponibilité à confirmer par l’hôtel',availableHeading:'Chambres disponibles à ces dates',chooseHeading:'Choisir une catégorie',liveNote:'Seules les catégories avec un stock suffisant sont affichées.',indicativeNote:'13 catégories publiées · tarifs indicatifs à confirmer par l’hôtel.'},
  ar:{adults:'البالغون',children:'الأطفال',ages:'أعمار الأطفال (اختياري)',sortBy:'ترتيب حسب السعر',low:'الأقل سعراً أولاً',high:'الأعلى سعراً أولاً',photos:'عرض الصور',choose:'اختر هذه الغرفة',selected:'تم الاختيار',perNight:' / الليلة',availableForDates:'غرفة متاحة لهذه التواريخ',confirmAvailability:'التوفر يتطلب تأكيد الفندق',availableHeading:'الغرف المتاحة لهذه التواريخ',chooseHeading:'اختر فئة الغرفة',liveNote:'تظهر الفئات التي يتوفر بها عدد كافٍ فقط.',indicativeNote:'13 فئة منشورة · الأسعار استرشادية وتخضع لتأكيد الفندق.'},
  pt:{adults:'Adultos',children:'Crianças',ages:'Idades das crianças (opcional)',sortBy:'Ordenar por preço',low:'Menor preço primeiro',high:'Maior preço primeiro',photos:'Ver fotos',choose:'Escolher este quarto',selected:'Selecionado',perNight:' / noite',availableForDates:'quarto(s) disponível(is) para estas datas',confirmAvailability:'Disponibilidade sujeita à confirmação do hotel',availableHeading:'Quartos disponíveis para estas datas',chooseHeading:'Escolha uma categoria',liveNote:'Apenas categorias com inventário suficiente são exibidas.',indicativeNote:'13 categorias publicadas · tarifas indicativas, sujeitas a confirmação.'},
  de:{adults:'Erwachsene',children:'Kinder',ages:'Alter der Kinder (optional)',sortBy:'Nach Preis sortieren',low:'Niedrigster Preis zuerst',high:'Höchster Preis zuerst',photos:'Fotos ansehen',choose:'Dieses Zimmer wählen',selected:'Ausgewählt',perNight:' / Nacht',availableForDates:'Zimmer für diese Daten verfügbar',confirmAvailability:'Verfügbarkeit muss vom Hotel bestätigt werden',availableHeading:'Für Ihre Daten verfügbare Zimmer',chooseHeading:'Zimmerkategorie wählen',liveNote:'Es werden nur Kategorien mit ausreichendem Bestand angezeigt.',indicativeNote:'13 veröffentlichte Kategorien · Richtpreise, vorbehaltlich Bestätigung.'},
  yo:{adults:'Àgbà',children:'Ọmọde',ages:'Ọjọ́-orí àwọn ọmọ (àṣàyàn)',sortBy:'Ṣètò nípa owó',low:'Owó kékeré kọ́kọ́',high:'Owó tó ga kọ́kọ́',photos:'Wo àwòrán',choose:'Yan yàrá yìí',selected:'A ti yan',perNight:' / alẹ́',availableForDates:'yàrá wà fún ọjọ́ wọ̀nyí',confirmAvailability:'Hotẹẹli gbọ́dọ̀ jẹ́rìí sí yíyan yìí',availableHeading:'Àwọn yàrá tó wà fún ọjọ́ rẹ',chooseHeading:'Yan irú yàrá',liveNote:'Àwọn irú yàrá tó ní iye tó tó nìkan ni a fi hàn.',indicativeNote:'Àwọn irú yàrá 13 · iye owó ìtọ́kasí, hotẹẹli yóò jẹ́rìí sí i.'},
  ha:{adults:'Manya',children:'Yara',ages:'Shekarun yara (na zaɓi)',sortBy:'Tsara ta farashi',low:'Mafi arha da farko',high:'Mafi tsada da farko',photos:'Duba hotuna',choose:'Zaɓi wannan ɗaki',selected:'An zaɓa',perNight:' / dare',availableForDates:'ɗaki akwai a waɗannan ranaku',confirmAvailability:'Dole otal ya tabbatar da samuwa',availableHeading:'Dakunan da suke akwai a ranakun nan',chooseHeading:'Zaɓi nau’in ɗaki',liveNote:'Ana nuna nau’ikan da ke da isassun dakuna kawai.',indicativeNote:'Nau’ikan ɗaki 13 · farashin kimantawa ne, sai otal ya tabbatar.'},
  ig:{adults:'Ndị okenye',children:'Ụmụaka',ages:'Afọ ụmụaka (nhọrọ)',sortBy:'Hazie site na ọnụahịa',low:'Nke dị ọnụ ala mbụ',high:'Nke dị ọnụ ahịa mbụ',photos:'Lee foto',choose:'Họrọ ọnụ ụlọ a',selected:'Ahọpụtara',perNight:' / abalị',availableForDates:'ọnụ ụlọ dị n’ụbọchị ndị a',confirmAvailability:'Ụlọ nkwari akụ ga-akwado nnweta',availableHeading:'Ụlọ dị n’ụbọchị ndị a',chooseHeading:'Họrọ ụdị ọnụ ụlọ',liveNote:'A na-egosi naanị ụdị nwere ọnụ ụlọ zuru ezu.',indicativeNote:'Ụdị ọnụ ụlọ 13 · ọnụahịa bụ atụmatụ, ụlọ nkwari akụ ga-akwado ya.'}
 }[chatLanguage]||{adults:'Adults',children:'Children',ages:'Children’s ages (optional)',sortBy:'Sort by price',low:'Lowest first',high:'Highest first',photos:'View photos',choose:'Choose this room',selected:'Selected',perNight:' / night',availableForDates:'room(s) available for your dates',confirmAvailability:'Availability requires hotel confirmation',availableHeading:'Rooms available for your dates',chooseHeading:'Choose a room category',liveNote:'Only categories with enough live inventory are shown.',indicativeNote:'13 published room and apartment categories · indicative rates, subject to hotel confirmation.'};
 const [availability,setAvailability]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [selectedRoomIds,setSelectedRoomIds]=useState([]);
 const [draft,setDraft]=useState(''),[unanswered,setUnanswered]=useState('');
 const [contactName,setContactName]=useState(''),[contactPhone,setContactPhone]=useState(''),[contactEmail,setContactEmail]=useState(''),[arrivalTime,setArrivalTime]=useState(''),[specialRequests,setSpecialRequests]=useState(''),[submitting,setSubmitting]=useState(false);
 const [bookingReference,setBookingReference]=useState(''),[trackingPhone,setTrackingPhone]=useState(''),[trackingBusy,setTrackingBusy]=useState(false),[submittedReference,setSubmittedReference]=useState('');
 const [messages,setMessages]=useState([{from:'assistant',text:ariText(siteLanguage,'welcome')}]);
 const scrollRef=useRef(null);
 const selected=useMemo(()=>roomCatalog.find(r=>r[0]===room),[room]);
 const fmt=n=>money?money(n):'₦'+Number(n).toLocaleString('en-NG');
 const add=(text,from='assistant')=>setMessages(v=>[...v,{from,text}]);
 useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=scrollRef.current.scrollHeight;},[messages,step,error]);
 const resetBooking=(language=chatLanguage)=>{setStep('dates');setCheckIn('');setCheckOut('');setAdults('2');setChildren('0');setChildAges('');setArrivalTime('');setSpecialRequests('');setRoomCount('1');setRoom('');setSelectedRoomIds([]);setAvailability(null);setError('');add(ariText(language,'bookPrompt'));};
 const showRates=(language=chatLanguage)=>{add(ariText(language,'rates')+'\n'+roomCatalog.map(([name,rate])=>name+': '+fmt(rate)).join('\n')+'\n'+ariText(language,'rateNote'));};
 const check=async()=>{
   setError('');
   if(!checkIn||!checkOut||checkIn<today()||checkOut<=checkIn){setError(tr('checkDates'));return;}
   if(Number(roomCount)<1||Number(roomCount)>10){setError(tr('roomCountError'));return;}
   setBusy(true);add(tr('checking')+' '+formatDate(checkIn)+' – '+formatDate(checkOut)+'.');
   try{
     const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_ANON_KEY},body:JSON.stringify({action:'availability',check_in:checkIn,check_out:checkOut})});
     const data=await response.json();if(!response.ok)throw new Error(data.error||'Availability could not be checked.');
     setAvailability(data);setSelectedRoomIds([]);setStep('rooms');
     if(data.inventory_configured){
       const available=(data.room_types||[]).filter(item=>Number(item.available_rooms)>0);
       add(available.length ? tr('available') : tr('none'));
     }else add(tr('notConfigured'));
   }catch(e){setError(e.message||'I could not check availability just now.');}
   finally{setBusy(false);}
 };
 const proceed=()=>{
   setError('');
   if(!room){setError(tr('chooseRoom'));return;}
   if(availability?.inventory_configured&&((availability.room_types||[]).find(item=>item.name===room)?.rooms||[]).length>0&&selectedRoomIds.length!==Number(roomCount)){setError(chatLanguage==='es'?'Selecciona exactamente '+roomCount+' habitaciones.':chatLanguage==='fr'?'Sélectionnez exactement '+roomCount+' chambres.':chatLanguage==='ar'?'يرجى اختيار '+roomCount+' غرف بالضبط.':'Select exactly '+roomCount+' individual rooms.');return;}
   const live=(availability?.room_types||[]).find(item=>item.name===room);
   const liveRoomIds=new Set((live?.rooms||[]).map(item=>item.id));
   if(selectedRoomIds.some(id=>!liveRoomIds.has(id))){setError(tr('roomChanged'));return;}
   if(availability?.inventory_configured&&(!live||Number(live.available_rooms)<Number(roomCount))){setError(tr('none'));return;}
   add(tr('contactPrompt'));
   setStep('contact');
 };
 const submitBooking=async()=>{
   setError('');
   if(!contactName.trim()||!contactPhone.trim()){setError(tr('contactRequired'));return;}
   setSubmitting(true);
   try{
     // Recheck the exact room IDs immediately before sending the request; admin changes may have happened while the chat was open.
     const latestResponse=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_ANON_KEY},body:JSON.stringify({action:'availability',check_in:checkIn,check_out:checkOut})});
     const latest=await latestResponse.json();
     if(!latestResponse.ok)throw new Error(latest.error||'Could not refresh room availability.');
     if(availability?.inventory_configured&&!latest.inventory_configured){setAvailability(latest);setSelectedRoomIds([]);setStep('rooms');throw new Error(tr('roomChanged'));}
     if(latest.inventory_configured){
       const liveType=(latest.room_types||[]).find(item=>item.name===room);
       const liveIds=new Set((latest.available_rooms||[]).map(item=>item.id));
       const liveTypeRoomIds=new Set((liveType?.rooms||[]).map(item=>item.id));
       const stillAvailable=selectedRoomIds.every(id=>liveIds.has(id)&&liveTypeRoomIds.has(id));
       if(!liveType||Number(liveType.available_rooms)<Number(roomCount)||!stillAvailable){
         setAvailability(latest);
         setSelectedRoomIds(current=>current.filter(id=>liveIds.has(id)));
         setStep('rooms');
         throw new Error(tr('roomChanged'));
       }
     }
   }catch(error){setSubmitting(false);setError(error.message||'Could not refresh room availability.');return;}
   const detail=['RESERVATION REQUEST VIA ARI ASSIST','Arrival: '+checkIn,'Departure: '+checkOut,'Nights: '+nightsBetween(checkIn,checkOut),'Rooms requested: '+roomCount,'Adults: '+adults,'Children: '+children,'Children ages: '+(childAges.trim()||'Not provided'),'Total guests: '+guests,'Expected arrival time: '+(arrivalTime||'Not specified'),'Special requests: '+(specialRequests.trim()||'None'),'Room preference: '+room,'Requested room numbers: '+(availability?.inventory_configured?selectedRoomIds.map(id=>(availability.available_rooms||[]).find(r=>r.id===id)?.room_number).filter(Boolean).join(', '):'Not assigned; hotel confirmation required'),'Inventory check: '+(availability?.inventory_configured?'Live inventory checked; subject to final hotel confirmation':'Inventory not configured; manual confirmation required')].join('\n');
   try{
     const result=await onBook?.({checkIn,checkOut,roomType:room,roomIds:selectedRoomIds,roomNumbers:selectedRoomIds.map(id=>(availability?.available_rooms||[]).find(r=>r.id===id)?.room_number).filter(Boolean),guests:Number(guests),adults:Number(adults),children:Number(children),childAges:childAges.trim(),arrivalTime,specialRequests:specialRequests.trim(),roomCount:Number(roomCount),message:detail,contactName:contactName.trim(),contactPhone:contactPhone.trim(),contactEmail:contactEmail.trim()});
     setSubmittedReference(result?.reference||'');
     setStep('sent');
     add(tr('sent')+(result?.reference?' Reference: '+result.reference+'.':'')+' This is an enquiry, not a confirmed reservation.');
   }catch(e){setError(e.message||'I could not send your request. Please check your details and try again.');}
   finally{setSubmitting(false);}
 };
 const trackBooking=async()=>{setError('');const copy=trackCopy[chatLanguage]||trackCopy.en;if(!bookingReference.trim()||trackingPhone.replace(/\D/g,'').length<7){setError(copy.required);return;}setTrackingBusy(true);try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_ANON_KEY},body:JSON.stringify({action:'track_booking',reference:bookingReference.trim(),phone:trackingPhone.trim()})});const data=await response.json();if(!response.ok)throw new Error(data.error||copy.failed);const booking=data.booking;add(copy.found+'\\n'+copy.reference+': '+booking.reference+'\\n'+copy.room+': '+booking.room_type+'\\n'+copy.arrival+': '+formatDate(booking.check_in)+'\\n'+copy.departure+': '+formatDate(booking.check_out)+'\\n'+(booking.is_request?'Request status':'Reservation status')+': '+booking.status.replace('enquiry_','').replaceAll('_',' ')+(booking.is_request?'\\nThis is an enquiry receipt, not a confirmed booking.':''));setStep('welcome');}catch(e){setError(e.message||copy.failed);}finally{setTrackingBusy(false);}};
 const answer=(raw)=>{
   const q=raw.trim();if(!q)return;
   add(q,'guest');setDraft('');setUnanswered('');
   const lang=detectAriLanguage(q,chatLanguage==='en'?'en':chatLanguage)||chatLanguage;
   if(lang!==chatLanguage&&chatLanguage==='en')setChatLanguage(lang);
   const intent=ariIntent(q,lang);
   if(intent==='greeting'){add(ariText(lang,'greeting'));return;}
   if(/track|tracking|booking status|reservation status|check my booking|rastrear|estado de reserva|suivi de réservation|تتبع الحجز|حالة الحجز/i.test(q)){setStep('tracking');add((trackCopy[lang]||trackCopy.en).prompt);return;}
   if(intent==='book'||/\b(?:i need|i want|looking for|find me|reserve|book|booking)\b.{0,45}\b(?:room|suite|apartment|accommodation|stay)\b/i.test(q)){
     const count=ariCount(q,lang);resetBooking(lang);
     if(count&&count<=10){setRoomCount(String(count));add(ariText(lang,'bookPrompt')+' ('+count+')');}
     const adultMatch=q.match(/\b(\d+)\s*adults?\b/i);
     const childMatch=q.match(/\b(\d+)\s*child(?:ren)?\b|\b(\d+)\s*kids?\b/i);
     if(adultMatch)setAdults(String(Math.min(20,Math.max(1,Number(adultMatch[1])))));
     if(childMatch)setChildren(String(Math.min(10,Math.max(0,Number(childMatch[1]||childMatch[2])))));
     const agesMatch=q.match(/(?:ages?|aged)\s*[: ]\s*([0-9, /and-]+)/i);
     if(agesMatch)setChildAges(agesMatch[1].trim());
     return;
   }
   const namedRoom=roomCatalog.find(([name])=>clean(q).includes(clean(name)));
   if(namedRoom){
     add(namedRoom[0]+': '+fmt(namedRoom[1])+' per room, per night, subject to confirmation. '+namedRoom[4]+' '+namedRoom[5]+'.');
     return;
   }
   if(intent==='price'){showRates(lang);return;}
   if(/\b(?:room types|types of room|show me rooms|room options|available rooms|list rooms)\b/i.test(q)){resetBooking(lang);return;}
   const responseKeys={payment:'paymentAnswer',breakfast:'breakfast',pool:'pool',checkin:'checkinAnswer',location:'location',restaurant:'restaurant',facilities:'facilitiesAnswer'};
   if(responseKeys[intent]){add(ariText(lang,responseKeys[intent]));return;}
   if(intent==='thanks'){add(ariText(lang,'thanks'));return;}
   const info=knowledge.find(item=>item.keys.some(key=>clean(q).includes(key)));
   if(info&&lang==='en'){add(info.a);return;}
   if(/room|suite|apartment|habitación|chambre|quarto|zimmer/i.test(q)){
     add(lang==='es'?'Aryhills ofrece habitaciones Classic, habitaciones y suites Luxury, habitaciones Exclusive y apartamentos Tower. Las tarifas orientativas publicadas oscilan entre ₦32.750 y ₦130.000 por noche.':lang==='fr'?'Aryhills propose des chambres Classic, des chambres et suites Luxury, des chambres Exclusive et des appartements Tower. Les tarifs indicatifs vont de ₦32 750 à ₦130 000 par nuit.':lang==='ar'?'يوفر Aryhills غرف Classic وأجنحة Luxury وغرف Exclusive وشقق Tower. تتراوح الأسعار الإرشادية بين ₦32,750 و₦130,000 لليلة.':'Aryhills publishes 13 room and apartment categories across Classic, Luxury, Exclusive and Tower collections. Indicative rates range from ₦32,750 to ₦130,000 per night.');return;
   }
   setUnanswered(q);add(ariText(lang,'noAnswer'));
 };
 const handleSubmit=e=>{e.preventDefault();answer(draft);};
 return <>
  <button className="concierge-launcher concierge-launcher-icon-only" onClick={()=>setOpen(true)} aria-label="Open Ari Assist" title="Ari Assist"><span className="concierge-launcher-icon"><MessageCircle size={23}/><i/></span></button>
  <AnimatePresence>{open&&<motion.aside className="concierge-panel" lang={chatLanguage} dir={chatLanguage==="ar"?"rtl":"ltr"} role="dialog" aria-modal="true" aria-label="Ari Assist booking assistant" initial={{opacity:0,y:22,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:18}} transition={{duration:.25}}>
   <header className="concierge-head"><div className="concierge-avatar"><Sparkles size={18}/></div><div><b>Ari Assist</b><small><i/> {chatLanguage==="es"?"Asistente digital de Aryhills":chatLanguage==="fr"?"Assistant numérique Aryhills":chatLanguage==="ar"?"مساعد الحجز الرقمي في Aryhills":chatLanguage==="pt"?"Assistente digital de reservas Aryhills":chatLanguage==="de"?"Digitaler Buchungsassistent von Aryhills":chatLanguage==="yo"?"Olùrànlọ́wọ́ ìforúkọsílẹ̀ Aryhills":chatLanguage==="ha"?"Mataimakin ajiyar ɗaki na Aryhills":chatLanguage==="ig"?"Onye enyemaka ndoputa Aryhills":"Aryhills digital booking assistant"}</small><label className="ari-language-control"><span>{tr("language")}</span><select value={chatLanguage} onChange={e=>{setChatLanguage(e.target.value);setSiteLanguage(e.target.value);add(ariText(e.target.value,"welcome"));}}>{languages.filter(item=>ariLanguages.includes(item.code)).map(item=><option key={item.code} value={item.code}>{item.native}</option>)}</select></label></div><button onClick={()=>setOpen(false)} aria-label="Close Ari Assist"><X size={19}/></button></header>
   <div className="concierge-messages" ref={scrollRef} aria-live="polite">
    {messages.map((m,i)=><div key={i} className={'concierge-message '+m.from}>{m.from==='assistant'&&<span className="concierge-mini-avatar">A</span>}<p>{m.text}</p></div>)}
    {step==='welcome'&&<div className="concierge-quick-actions">
      <button onClick={resetBooking}><CalendarDays size={15}/> {tr("bookButton")} <ArrowRight size={14}/></button>
      <button onClick={()=>{setStep("tracking");add((trackCopy[chatLanguage]||trackCopy.en).prompt);}}>{(trackCopy[chatLanguage]||trackCopy.en).button}</button>
      <button onClick={showRates}>{tr("ratesButton")}</button>
      <button onClick={()=>answer('How can I pay?')}>{tr("payment")}</button>
      <button onClick={()=>answer('What are your check-in and check-out times?')}>{tr("checkin")}</button>
      <button onClick={()=>answer('What facilities are available?')}>{tr("facilities")}</button>
      <button onClick={()=>answer('Tell me about hotel policies.')}>{tr("policies")}</button>
    </div>}
    {step==='dates'&&<div className="concierge-form-card">
      <label>{tr("rooms")}<select value={roomCount} onChange={e=>setRoomCount(e.target.value)}>{Array.from({length:10},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} {n===1?'room':'rooms'}</option>)}</select></label>
      <BrandedDatePicker label={tr("arrival")} min={today()} value={checkIn} onChange={setCheckIn}/>
      <BrandedDatePicker label={tr("departure")} min={checkIn||today()} value={checkOut} onChange={setCheckOut}/>
      <div className="ari-guest-grid"><label>{guestLabels.adults}<select value={adults} onChange={e=>setAdults(e.target.value)}>{Array.from({length:20},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}</option>)}</select></label><label>{guestLabels.children}<select value={children} onChange={e=>setChildren(e.target.value)}>{Array.from({length:11},(_,i)=>i).map(n=><option key={n} value={n}>{n}</option>)}</select></label></div>
      {Number(children)>0&&<label>{guestLabels.ages}<input type="text" value={childAges} onChange={e=>setChildAges(e.target.value)} placeholder="e.g. 4, 8"/></label>}
      <button disabled={busy} onClick={check}>{busy?tr('checkingNow'):tr('checkAvailability')} <ArrowRight size={15}/></button>
    </div>}
    {step==='rooms'&&<div className="concierge-form-card">
      <div className="concierge-rate"><b>{formatDate(checkIn)} – {formatDate(checkOut)} · {nightsBetween(checkIn,checkOut)} night(s)</b><small>{roomCount} room(s) · {adults} adult(s) · {children} child(ren)</small></div>
      <div className="ari-room-picker-heading"><b>{availability?.inventory_configured?guestLabels.availableHeading:guestLabels.chooseHeading}</b><small>{availability?.inventory_configured?guestLabels.liveNote:guestLabels.indicativeNote}</small></div>
      {Number(adults)>Number(roomCount)*2&&<p className="concierge-error">Most published room categories list a maximum of two adults per room. Tower apartment occupancy is not published and must be confirmed by the hotel.</p>}
      {Number(children)>0&&<p className="ari-occupancy-note">Most room detail pages list no child occupancy. Please confirm the children’s ages and sleeping arrangements with the hotel before the stay is finalised.</p>}
      <div className="ari-room-sort"><label>{guestLabels.sortBy}<select value={roomSort} onChange={e=>setRoomSort(e.target.value)}><option value="low">{guestLabels.low}</option><option value="high">{guestLabels.high}</option></select></label></div>
      <div className="ari-room-options">
        {roomCatalog.filter(([name,rate,image,category,description,details,capacity])=>(!availability?.inventory_configured||Number((availability.room_types||[]).find(item=>item.name===name)?.available_rooms||0)>=Number(roomCount))&&(!capacity||Number(adults)<=Number(capacity)*Number(roomCount))).sort((a,b)=>roomSort==='high'?b[1]-a[1]:a[1]-b[1]).map(([name,rate,image,category,description,details])=>{
          const liveCount=(availability?.room_types||[]).find(item=>item.name===name)?.available_rooms;
          return <article key={name} className={'ari-room-option'+(room===name?' selected':'')}>
          <button type="button" className="ari-room-option-image" onClick={()=>window.dispatchEvent(new CustomEvent('aryhills:open-gallery',{detail:{src:image,category}}))} aria-label={`View ${name} photographs in the gallery`}><img src={image} alt={name} loading="lazy" decoding="async"/><span>{guestLabels.photos.toUpperCase()}</span></button>
          <div className="ari-room-option-copy"><span>{category.toUpperCase()}</span><b>{name}</b><p>{description}</p><small className="ari-room-option-details">{details}</small><small className="ari-room-option-availability">{availability?.inventory_configured?liveCount+' '+guestLabels.availableForDates:guestLabels.confirmAvailability}</small><strong>{fmt(rate)}<small>{guestLabels.perNight}</small></strong></div>
          <button type="button" className="ari-room-option-select" onClick={()=>{setRoom(name);setSelectedRoomIds([]);}}>{room===name?guestLabels.selected.toUpperCase():guestLabels.choose.toUpperCase()}</button>
        </article>})}
      </div>
      {availability?.inventory_configured&&room&&<div className="ari-room-picks"><p>Select {roomCount} individual room(s) from the live inventory</p>{((availability.room_types||[]).find(item=>item.name===room)?.rooms||[]).map(item=><label key={item.id}><input type="checkbox" checked={selectedRoomIds.includes(item.id)} disabled={!selectedRoomIds.includes(item.id)&&selectedRoomIds.length>=Number(roomCount)} onChange={e=>setSelectedRoomIds(current=>e.target.checked?[...current,item.id]:current.filter(id=>id!==item.id))}/><span><b>{item.room_number}</b><small>{item.floor_label||room}</small></span></label>)}</div>}
      {selected&&<div className="concierge-rate"><b>{selected[0]}</b><strong>{fmt(selected[1])}<small> / room / night · indicative</small></strong><small>Estimated stay total: {fmt(Number(selected[1])*Number(roomCount)*nightsBetween(checkIn,checkOut))} for {roomCount} room(s) · {nightsBetween(checkIn,checkOut)} night(s). Final rate is confirmed by the hotel.</small><button type="button" className="concierge-secondary" onClick={()=>window.dispatchEvent(new CustomEvent('aryhills:open-gallery',{detail:{src:selected[2],category:selected[3]}}))}>View room photographs in gallery</button></div>}
      {availability?.inventory_configured&&!(availability.room_types||[]).some(item=>Number(item.available_rooms)>=Number(roomCount))&&<p className="concierge-error">No category currently shows enough available rooms for this request. Try different dates or contact reservations.</p>}
      <button onClick={proceed}>{tr("continue")} <ArrowRight size={15}/></button>
      <button type="button" className="concierge-secondary" onClick={()=>{setStep('dates');add('No problem. Let’s change the dates or number of rooms.');}}>{tr("changeDates")}</button>
    </div>}
    {step==='tracking'&&<div className="concierge-form-card"><div className="concierge-rate"><b>{(trackCopy[chatLanguage]||trackCopy.en).title}</b><small>{(trackCopy[chatLanguage]||trackCopy.en).hint}</small></div><label>{(trackCopy[chatLanguage]||trackCopy.en).reference}<input type="text" autoComplete="off" value={bookingReference} onChange={e=>setBookingReference(e.target.value.toUpperCase())} placeholder={(trackCopy[chatLanguage]||trackCopy.en).referencePlaceholder}/></label><label>{(trackCopy[chatLanguage]||trackCopy.en).phone}<input type="tel" autoComplete="tel" value={trackingPhone} onChange={e=>setTrackingPhone(e.target.value)} placeholder={(trackCopy[chatLanguage]||trackCopy.en).phonePlaceholder}/></label><button disabled={trackingBusy} onClick={trackBooking}>{trackingBusy?(trackCopy[chatLanguage]||trackCopy.en).checking:(trackCopy[chatLanguage]||trackCopy.en).submit} <ArrowRight size={15}/></button><button type="button" className="concierge-secondary" onClick={()=>setStep('welcome')}>{(trackCopy[chatLanguage]||trackCopy.en).back}</button></div>}
    {step==='contact'&&<div className="concierge-form-card">
      <div className="concierge-rate"><b>{tr("summary")}</b><small>{roomCount} room(s) · {adults} adult(s) · {children} child(ren) · {nightsBetween(checkIn,checkOut)} night(s)</small><small>{formatDate(checkIn)} to {formatDate(checkOut)} · {room}</small><small>{guestLabels.adults}: {adults} · {guestLabels.children}: {children}{Number(children)>0&&childAges.trim()?' · '+guestLabels.ages+': '+childAges:''}</small></div>
      <label>{tr("fullName")}<input type="text" autoComplete="name" value={contactName} onChange={e=>setContactName(e.target.value)} placeholder={tr("namePlaceholder")}/></label>
      <label>{tr("phone")}<input type="tel" autoComplete="tel" value={contactPhone} onChange={e=>setContactPhone(e.target.value)} placeholder={tr("phonePlaceholder")}/></label>
      <label>{tr("email")}<input type="email" autoComplete="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} placeholder={tr("emailPlaceholder")}/></label>
      <label>Expected arrival time (optional)<input type="time" value={arrivalTime} onChange={e=>setArrivalTime(e.target.value)}/></label>
      <label>Special requests (optional)<textarea rows={3} value={specialRequests} onChange={e=>setSpecialRequests(e.target.value)} placeholder="For example: early check-in request, anniversary setup, room preference…"/></label>
      <button disabled={submitting} onClick={submitBooking}>{submitting?<><span className="ary-inline-spinner" aria-hidden="true"/>{tr('sending')}</>:tr('sendRequest')} <ArrowRight size={15}/></button>
      <button type="button" className="concierge-secondary" onClick={()=>setStep('rooms')}>{tr("backRooms")}</button>
    </div>}
    {step==='sent'&&<div className="concierge-complete"><Check size={20}/><b>Enquiry received.</b>{submittedReference&&<ReservationTicket reference={submittedReference} booking={{name:contactName,phone:contactPhone,email:contactEmail,room,checkIn,checkOut,guests,roomCount}}/>}<span>Your request has reached the hotel team. This is not a confirmed reservation and no room is held yet. Aryhills will contact you to confirm availability, final rates and payment arrangements.</span><button onClick={()=>{setStep('welcome');add('What else can I help with?');}}>Ask another question</button></div>}
    {unanswered&&<button className="concierge-handoff" onClick={()=>{onEnquire?.({subject:'Question from Ari Assist',kind:'general',message:'Guest question: '+unanswered});setUnanswered('');setOpen(false);}}>Send question to reservations <ArrowRight size={14}/></button>}
    {error&&<p className="concierge-error" role="alert">{error}</p>}
   </div>
   <form className="concierge-compose" onSubmit={handleSubmit}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={tr("chatPlaceholder")} aria-label="Message Ari Assist"/><button type="submit" aria-label="Send message" disabled={!draft.trim()}><Send size={16}/></button></form>
   <footer className="concierge-foot"><span>ARYHILLS HOTEL & TOWERS</span><small>Live inventory is checked where configured.</small></footer>
  </motion.aside>}</AnimatePresence>
 </>;
}
