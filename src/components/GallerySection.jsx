import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';

const photos = [
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-bar-01-card.jpg",
    "alt": "Bar at Aryhills Hotel and Tower, view 1",
    "category": "Restaurant & bar",
    "title": "Bar · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-bar-02-card.jpg",
    "alt": "Bar at Aryhills Hotel and Tower, view 2",
    "category": "Restaurant & bar",
    "title": "Bar · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-bar-03-card.jpg",
    "alt": "Bar at Aryhills Hotel and Tower, view 3",
    "category": "Restaurant & bar",
    "title": "Bar · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-board-room-01-card.jpg",
    "alt": "Board Room at Aryhills Hotel and Tower, view 1",
    "category": "Board room",
    "title": "Board Room · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-board-room-02-card.jpg",
    "alt": "Board Room at Aryhills Hotel and Tower, view 2",
    "category": "Board room",
    "title": "Board Room · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-board-room-03-card.jpg",
    "alt": "Board Room at Aryhills Hotel and Tower, view 3",
    "category": "Board room",
    "title": "Board Room · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-board-room-04-card.jpg",
    "alt": "Board Room at Aryhills Hotel and Tower, view 4",
    "category": "Board room",
    "title": "Board Room · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-01-card.jpg",
    "alt": "Deluxe Room at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Deluxe Room · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-02-card.jpg",
    "alt": "Deluxe Room at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Deluxe Room · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-03-card.jpg",
    "alt": "Deluxe Room at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Deluxe Room · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-04-card.jpg",
    "alt": "Deluxe Room at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Deluxe Room · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-room-05-card.jpg",
    "alt": "Deluxe Room at Aryhills Hotel and Tower, view 5",
    "category": "Rooms & suites",
    "title": "Deluxe Room · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-01-card.jpg",
    "alt": "Deluxe Suite at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Deluxe Suite · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-02-card.jpg",
    "alt": "Deluxe Suite at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Deluxe Suite · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-03-card.jpg",
    "alt": "Deluxe Suite at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Deluxe Suite · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-04-card.jpg",
    "alt": "Deluxe Suite at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Deluxe Suite · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-deluxe-suite-05-card.jpg",
    "alt": "Deluxe Suite at Aryhills Hotel and Tower, view 5",
    "category": "Rooms & suites",
    "title": "Deluxe Suite · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-executive-room-01-card.jpg",
    "alt": "Executive Room at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Executive Room · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-executive-room-02-card.jpg",
    "alt": "Executive Room at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Executive Room · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-executive-room-03-card.jpg",
    "alt": "Executive Room at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Executive Room · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-executive-room-04-card.jpg",
    "alt": "Executive Room at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Executive Room · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-garden-01-card.jpg",
    "alt": "Garden at Aryhills Hotel and Tower, view 1",
    "category": "Pool & garden",
    "title": "Garden · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-garden-02-card.jpg",
    "alt": "Garden at Aryhills Hotel and Tower, view 2",
    "category": "Pool & garden",
    "title": "Garden · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-01-card.jpg",
    "alt": "Luxury Ambassadorial Suite at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Luxury Ambassadorial Suite · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-02-card.jpg",
    "alt": "Luxury Ambassadorial Suite at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Luxury Ambassadorial Suite · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-03-card.jpg",
    "alt": "Luxury Ambassadorial Suite at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Luxury Ambassadorial Suite · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-04-card.jpg",
    "alt": "Luxury Ambassadorial Suite at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Luxury Ambassadorial Suite · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-05-card.jpg",
    "alt": "Luxury Ambassadorial Suite at Aryhills Hotel and Tower, view 5",
    "category": "Rooms & suites",
    "title": "Luxury Ambassadorial Suite · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-01-card.jpg",
    "alt": "Luxury Apartment at Aryhills Hotel and Tower, view 1",
    "category": "Tower apartments",
    "title": "Luxury Apartment · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-02-card.jpg",
    "alt": "Luxury Apartment at Aryhills Hotel and Tower, view 2",
    "category": "Tower apartments",
    "title": "Luxury Apartment · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-03-card.jpg",
    "alt": "Luxury Apartment at Aryhills Hotel and Tower, view 3",
    "category": "Tower apartments",
    "title": "Luxury Apartment · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-04-card.jpg",
    "alt": "Luxury Apartment at Aryhills Hotel and Tower, view 4",
    "category": "Tower apartments",
    "title": "Luxury Apartment · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-apartment-05-card.jpg",
    "alt": "Luxury Apartment at Aryhills Hotel and Tower, view 5",
    "category": "Tower apartments",
    "title": "Luxury Apartment · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-01-card.jpg",
    "alt": "Luxury Executive Room at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Luxury Executive Room · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-02-card.jpg",
    "alt": "Luxury Executive Room at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Luxury Executive Room · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-03-card.jpg",
    "alt": "Luxury Executive Room at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Luxury Executive Room · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-04-card.jpg",
    "alt": "Luxury Executive Room at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Luxury Executive Room · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-executive-room-05-card.jpg",
    "alt": "Luxury Executive Room at Aryhills Hotel and Tower, view 5",
    "category": "Rooms & suites",
    "title": "Luxury Executive Room · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-private-suite-01-card.jpg",
    "alt": "Luxury Private Suite at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Luxury Private Suite · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-private-suite-02-card.jpg",
    "alt": "Luxury Private Suite at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Luxury Private Suite · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-private-suite-03-card.jpg",
    "alt": "Luxury Private Suite at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Luxury Private Suite · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-private-suite-04-card.jpg",
    "alt": "Luxury Private Suite at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Luxury Private Suite · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-01-card.jpg",
    "alt": "Luxury Royal Executive Suite at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Luxury Royal Executive Suite · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-02-card.jpg",
    "alt": "Luxury Royal Executive Suite at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Luxury Royal Executive Suite · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-03-card.jpg",
    "alt": "Luxury Royal Executive Suite at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Luxury Royal Executive Suite · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-04-card.jpg",
    "alt": "Luxury Royal Executive Suite at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Luxury Royal Executive Suite · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-luxury-royal-executive-suite-05-card.jpg",
    "alt": "Luxury Royal Executive Suite at Aryhills Hotel and Tower, view 5",
    "category": "Rooms & suites",
    "title": "Luxury Royal Executive Suite · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-pool-01-card.jpg",
    "alt": "Swimming Pool at Aryhills Hotel and Tower, view 1",
    "category": "Pool & garden",
    "title": "Swimming Pool · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-pool-02-card.jpg",
    "alt": "Swimming Pool at Aryhills Hotel and Tower, view 2",
    "category": "Pool & garden",
    "title": "Swimming Pool · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-pool-03-card.jpg",
    "alt": "Swimming Pool at Aryhills Hotel and Tower, view 3",
    "category": "Pool & garden",
    "title": "Swimming Pool · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-private-suite-01-card.jpg",
    "alt": "Private Suite at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Private Suite · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-private-suite-02-card.jpg",
    "alt": "Private Suite at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Private Suite · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-private-suite-03-card.jpg",
    "alt": "Private Suite at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Private Suite · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-private-suite-04-card.jpg",
    "alt": "Private Suite at Aryhills Hotel and Tower, view 4",
    "category": "Rooms & suites",
    "title": "Private Suite · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-private-suite-05-card.jpg",
    "alt": "Private Suite at Aryhills Hotel and Tower, view 5",
    "category": "Rooms & suites",
    "title": "Private Suite · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-restaurant-01-card.jpg",
    "alt": "Restaurant at Aryhills Hotel and Tower, view 1",
    "category": "Restaurant & bar",
    "title": "Restaurant · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-restaurant-02-card.jpg",
    "alt": "Restaurant at Aryhills Hotel and Tower, view 2",
    "category": "Restaurant & bar",
    "title": "Restaurant · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-restaurant-03-card.jpg",
    "alt": "Restaurant at Aryhills Hotel and Tower, view 3",
    "category": "Restaurant & bar",
    "title": "Restaurant · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-standard-room-01-card.jpg",
    "alt": "Standard Room at Aryhills Hotel and Tower, view 1",
    "category": "Rooms & suites",
    "title": "Standard Room · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-standard-room-02-card.jpg",
    "alt": "Standard Room at Aryhills Hotel and Tower, view 2",
    "category": "Rooms & suites",
    "title": "Standard Room · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-standard-room-03-card.jpg",
    "alt": "Standard Room at Aryhills Hotel and Tower, view 3",
    "category": "Rooms & suites",
    "title": "Standard Room · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-01-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 1",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 1"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-02-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 2",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 2"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-03-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 3",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 3"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-04-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 4",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 4"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-05-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 5",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 5"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-06-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 6",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 6"
  },
  {
    "src": "https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-07-card.jpg",
    "alt": "Tower Apartment at Aryhills Hotel and Tower, view 7",
    "category": "Tower apartments",
    "title": "Tower Apartment · view 7"
  }
];

const categories = ['All', 'Rooms & suites', 'Tower apartments', 'Restaurant & bar', 'Pool & garden', 'Board room'];
const ease = [0.22, 1, 0.36, 1];

export default function GallerySection() {
  const [category, setCategory] = useState('All');
  const [active, setActive] = useState(-1);
  const visible = category === 'All' ? photos : photos.filter(photo => photo.category === category);
  const current = active < 0 ? null : visible[active];

  useEffect(() => {
    if (!current) return;
    const onKey = event => {
      if (event.key === 'Escape') setActive(-1);
      if (event.key === 'ArrowRight') setActive(index => (index + 1) % visible.length);
      if (event.key === 'ArrowLeft') setActive(index => (index - 1 + visible.length) % visible.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [current, visible.length]);

  useEffect(() => { setActive(-1); }, [category]);

  return <section className="gallery-section section-pad" id="gallery">
    <div className="gallery-heading">
      <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .3 }} transition={{ duration: .85, ease }}>
        <div className="eyebrow"><span/> A LOOK INSIDE ARYHILLS</div>
        <h2>Spaces worth<br/><em>remembering.</em></h2>
      </motion.div>
      <motion.p initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .8, delay: .12, ease }}>
        A closer look at the rooms, apartments and places to gather across the hotel.
      </motion.p>
    </div>
    <div className="gallery-filters" role="group" aria-label="Filter gallery images">
      {categories.map((item, index) => <button key={item} type="button" className={category === item ? 'active' : ''} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <motion.div className="gallery-grid" layout>
      <AnimatePresence mode="popLayout">
        {visible.map((photo, index) => <motion.button
          key={photo.src}
          type="button"
          className={`gallery-tile gallery-tile-${index % 7}`}
          layout
          initial={{ opacity: 0, y: 26, scale: .985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: .97 }}
          transition={{ duration: .55, delay: Math.min(index % 4, 3) * .055, ease }}
          onClick={() => setActive(index)}
          aria-label={`View ${photo.title}`}
        >
          <img src={photo.src} alt={photo.alt} loading={index < 8 ? 'eager' : 'lazy'} decoding="async"/>
          <span className="gallery-tile-shade"/>
          <span className="gallery-tile-caption"><small>{photo.category}</small><strong>{photo.title}</strong><i><ArrowUpRight size={17}/></i></span>
        </motion.button>)}
      </AnimatePresence>
    </motion.div>
    <div className="gallery-footnote"><span>THE ARYHILLS COLLECTION</span><span>{visible.length.toString().padStart(2, '0')} / 68 PHOTOGRAPHS</span></div>

    <AnimatePresence>
      {current && <motion.div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={current.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => { if (event.target === event.currentTarget) setActive(-1); }}>
        <button className="gallery-close" onClick={() => setActive(-1)} aria-label="Close image"><X/></button>
        <button className="gallery-prev" onClick={() => setActive(index => (index - 1 + visible.length) % visible.length)} aria-label="Previous image"><ChevronLeft/></button>
        <motion.figure key={current.src} initial={{ opacity: 0, scale: .975, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .35, ease }}>
          <img src={current.src} alt={current.alt}/>
          <figcaption><span>{current.category}</span><strong>{current.title}</strong><small>{active + 1} / {visible.length}</small></figcaption>
        </motion.figure>
        <button className="gallery-next" onClick={() => setActive(index => (index + 1) % visible.length)} aria-label="Next image"><ChevronRight/></button>
      </motion.div>}
    </AnimatePresence>
  </section>;
}
