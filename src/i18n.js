import {createContext,useContext,useEffect,useMemo,useState} from 'react';
export const languages=[
{code:'en',native:'English',dir:'ltr',locale:'en-NG'},
{code:'fr',native:'Français',dir:'ltr',locale:'fr-FR'},
{code:'es',native:'Español',dir:'ltr',locale:'es-ES'},
{code:'pt',native:'Português',dir:'ltr',locale:'pt-PT'},
{code:'de',native:'Deutsch',dir:'ltr',locale:'de-DE'},
{code:'ar',native:'العربية',dir:'rtl',locale:'ar-SA'},
{code:'yo',native:'Yorùbá',dir:'ltr',locale:'yo-NG'},
{code:'ha',native:'Hausa',dir:'ltr',locale:'ha-NG'},
{code:'ig',native:'Asụsụ Igbo',dir:'ltr',locale:'ig-NG'},
{code:'zh',native:'中文',dir:'ltr',locale:'zh-CN'},
{code:'hi',native:'हिन्दी',dir:'ltr',locale:'hi-IN'},
{code:'sw',native:'Kiswahili',dir:'ltr',locale:'sw-KE'},
{code:'it',native:'Italiano',dir:'ltr',locale:'it-IT'},
{code:'nl',native:'Nederlands',dir:'ltr',locale:'nl-NL'},
{code:'tr',native:'Türkçe',dir:'ltr',locale:'tr-TR'},
{code:'ru',native:'Русский',dir:'ltr',locale:'ru-RU'},
{code:'ja',native:'日本語',dir:'ltr',locale:'ja-JP'},
{code:'ko',native:'한국어',dir:'ltr',locale:'ko-KR'}
];
const translations={
fr:{stay:'Séjour',experience:'Expérience',spaces:'Espaces & événements',gallery:'Galerie',story:'Notre histoire',reserve:'Réserver un séjour',discover:'Découvrir Aryhills',check:'Vérifier les disponibilités',guests:'Voyageurs',checkin:'Arrivée',checkout:'Départ',bookingTitle:'Faites place à un meilleur séjour.',bookingNote:'Réservation directe · Paiement à l’hôtel · Sans frais',explore:'Découvrir toutes les chambres',send:'Envoyer la demande',sending:'Envoi en cours…',name:'Votre nom',phone:'Téléphone',email:'Adresse e-mail'},
es:{stay:'Estancia',experience:'Experiencia',spaces:'Espacios y eventos',gallery:'Galería',story:'Nuestra historia',reserve:'Reservar estancia',discover:'Descubrir Aryhills',check:'Consultar disponibilidad',guests:'Huéspedes',checkin:'Entrada',checkout:'Salida',bookingTitle:'Haz espacio para una mejor estancia.',bookingNote:'Reserva directa · Paga en el hotel · Sin cargos',explore:'Ver todas las habitaciones',send:'Enviar solicitud',sending:'Enviando…',name:'Tu nombre',phone:'Teléfono',email:'Correo electrónico'},
pt:{stay:'Estadia',experience:'Experiência',spaces:'Espaços e eventos',gallery:'Galeria',story:'A nossa história',reserve:'Reservar estadia',discover:'Descobrir Aryhills',check:'Consultar disponibilidade',guests:'Hóspedes',checkin:'Entrada',checkout:'Saída',bookingTitle:'Dê espaço a uma estadia melhor.',bookingNote:'Reserva direta · Pague no hotel · Sem taxas',explore:'Explorar todos os quartos',send:'Enviar pedido',sending:'A enviar…',name:'O seu nome',phone:'Telefone',email:'E-mail'},
de:{stay:'Aufenthalt',experience:'Erlebnis',spaces:'Räume & Veranstaltungen',gallery:'Galerie',story:'Unsere Geschichte',reserve:'Aufenthalt buchen',discover:'Aryhills entdecken',check:'Verfügbarkeit prüfen',guests:'Gäste',checkin:'Anreise',checkout:'Abreise',bookingTitle:'Raum für einen besseren Aufenthalt.',bookingNote:'Direktbuchung · Zahlung im Hotel · Keine Gebühren',explore:'Alle Zimmer ansehen',send:'Anfrage senden',sending:'Wird gesendet…',name:'Ihr Name',phone:'Telefon',email:'E-Mail'},
ar:{stay:'الإقامة',experience:'التجربة',spaces:'القاعات والفعاليات',gallery:'معرض الصور',story:'قصتنا',reserve:'احجز إقامتك',discover:'اكتشف أري هيلز',check:'تحقق من التوافر',guests:'النزلاء',checkin:'تسجيل الوصول',checkout:'تسجيل المغادرة',bookingTitle:'امنح نفسك إقامة أفضل.',bookingNote:'حجز مباشر · الدفع في الفندق · بدون رسوم',explore:'استكشف جميع الغرف',send:'إرسال الطلب',sending:'جارٍ الإرسال…',name:'الاسم',phone:'رقم الهاتف',email:'البريد الإلكتروني'},
yo:{stay:'Ibugbe',experience:'Iriri',spaces:'Àwọn ibi ayẹyẹ',gallery:'Àwòrán',story:'Ìtàn wa',reserve:'Ṣe ìforúkọsílẹ̀',discover:'Ṣàwárí Aryhills',check:'Ṣàyẹ̀wò àyè',guests:'Àwọn àlejò',checkin:'Ọjọ́ dé',checkout:'Ọjọ́ kúrò',bookingTitle:'Ṣe ààyè fún ìgbé ayé tó dára.',bookingNote:'Ìforúkọsílẹ̀ taara · San ní hotẹẹli · Kò sí owó míì',explore:'Wo gbogbo yàrá',send:'Fi ìbéèrè ránṣẹ́',sending:'Ó ń lọ…',name:'Orúkọ rẹ',phone:'Nọ́mbà fóònù',email:'Ímeèlì'},
ha:{stay:'Masauki',experience:'Kwarewa',spaces:'Wurare da bukukuwa',gallery:'Hotuna',story:'Tarihinmu',reserve:'Yi ajiyar masauki',discover:'Gano Aryhills',check:'Duba samuwa',guests:'Baƙi',checkin:'Ranar zuwa',checkout:'Ranar tashi',bookingTitle:'Sanya wuri don kyakkyawan zama.',bookingNote:'Ajiya kai tsaye · Biya a otal · Babu ƙarin kuɗi',explore:'Duba dukkan dakuna',send:'Aika buƙata',sending:'Ana aikawa…',name:'Sunanka',phone:'Lambar waya',email:'Imel'},
ig:{stay:'Ebe obibi',experience:'Ahụmịhe',spaces:'Ebe mmemme',gallery:'Foto',story:'Akụkọ anyị',reserve:'Debe ebe obibi',discover:'Chọpụta Aryhills',check:'Lelee ohere',guests:'Ndị ọbịa',checkin:'Ụbọchị mbata',checkout:'Ụbọchị ọpụpụ',bookingTitle:'Mee ohere maka ezumike ka mma.',bookingNote:'Ndobe ozugbo · Kwụọ ụgwọ n’ụlọ nkwari akụ · Enweghị ụgwọ mgbakwunye',explore:'Lelee ụlọ niile',send:'Zipu arịrịọ',sending:'A na-eziga…',name:'Aha gị',phone:'Nọmba ekwentị',email:'Ozi-e'},
zh:{stay:'住宿',experience:'体验',spaces:'场地与活动',gallery:'图片库',story:'关于我们',reserve:'预订住宿',discover:'探索 Aryhills',check:'查询空房',guests:'宾客',checkin:'入住',checkout:'退房',bookingTitle:'为更美好的住宿留出空间。',bookingNote:'直接预订 · 到店付款 · 无预订费',explore:'查看所有客房',send:'发送咨询',sending:'正在发送…',name:'姓名',phone:'电话号码',email:'电子邮箱'},
hi:{stay:'ठहरना',experience:'अनुभव',spaces:'कार्यक्रम स्थल',gallery:'गैलरी',story:'हमारी कहानी',reserve:'ठहरने की बुकिंग',discover:'Aryhills देखें',check:'उपलब्धता जाँचें',guests:'मेहमान',checkin:'आगमन',checkout:'प्रस्थान',bookingTitle:'बेहतर ठहराव के लिए जगह बनाएँ।',bookingNote:'सीधी बुकिंग · होटल में भुगतान · कोई शुल्क नहीं',explore:'सभी कमरे देखें',send:'अनुरोध भेजें',sending:'भेजा जा रहा है…',name:'आपका नाम',phone:'फ़ोन नंबर',email:'ईमेल पता'},
sw:{stay:'Malazi',experience:'Uzoefu',spaces:'Ukumbi na hafla',gallery:'Picha',story:'Hadithi yetu',reserve:'Weka nafasi',discover:'Gundua Aryhills',check:'Angalia upatikanaji',guests:'Wageni',checkin:'Kuingia',checkout:'Kutoka',bookingTitle:'Jipatie nafasi ya kukaa vizuri.',bookingNote:'Uhifadhi wa moja kwa moja · Lipa hotelini · Hakuna ada',explore:'Tazama vyumba vyote',send:'Tuma ombi',sending:'Inatumwa…',name:'Jina lako',phone:'Nambari ya simu',email:'Barua pepe'}
};
const Context=createContext(null);
export function LanguageProvider({children}){const [code,setCode]=useState(()=>{try{return localStorage.getItem('aryhills-language')||'en'}catch{return 'en'}});const language=languages.find(x=>x.code===code)||languages[0];useEffect(()=>{try{localStorage.setItem('aryhills-language',code)}catch{}document.documentElement.lang=code;document.documentElement.dir=language.dir;document.documentElement.dataset.language=code},[code,language]);const value=useMemo(()=>({code,language,setCode,t:key=>translations[code]?.[key]||translations.en?.[key]||key}),[code,language]);return <Context.Provider value={value}>{children}</Context.Provider>}
export function useLanguage(){return useContext(Context)||{code:'en',language:languages[0],setCode:()=>{},t:key=>key}}
export function LanguageSwitcher(){const {code,setCode}=useLanguage();return <label className="language-switcher"><span className="sr-only">Choose language</span><select aria-label="Choose language" value={code} onChange={e=>setCode(e.target.value)}>{languages.map(x=><option key={x.code} value={x.code}>{x.native}</option>)}</select></label>}
