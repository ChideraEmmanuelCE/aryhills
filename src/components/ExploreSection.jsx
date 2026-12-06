import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

const spaces = [
  { title: 'Rooms & suites', note: 'Rest, reset and settle in', image: 'https://aryhills.com/images/hotel/cards/aryhills-luxury-ambassadorial-suite-01-card.jpg', galleryIndex: 0, className: 'ary-explore-card-large' },
  { title: 'Tower apartments', note: 'A little more room to stay', image: 'https://aryhills.com/images/hotel/cards/aryhills-tower-apartment-03-card.jpg', galleryIndex: 1 },
  { title: 'Restaurant', note: 'Good food, easy company', image: 'https://aryhills.com/images/hotel/cards/aryhills-restaurant-01-card.jpg', galleryIndex: 2 },
  { title: 'Bar', note: 'Unwind into the evening', image: 'https://aryhills.com/images/hotel/cards/aryhills-bar-01-card.jpg', galleryIndex: 2 },
  { title: 'Swimming pool', note: 'Long afternoons by the water', image: 'https://aryhills.com/images/hotel/cards/aryhills-pool-01-card.jpg', galleryIndex: 3 },
  { title: 'Garden', note: 'Open air and quiet corners', image: 'https://aryhills.com/images/hotel/cards/aryhills-garden-01-card.jpg', galleryIndex: 3 },
  { title: 'Board room', note: 'A considered space to meet', image: 'https://aryhills.com/images/hotel/cards/aryhills-board-room-01-card.jpg', galleryIndex: 4 },
];
const ease = [0.19, 1, 0.22, 1];

export default function ExploreSection() {
  return <section className="ary-explore-section section-pad" id="explore">
    <div className="ary-explore-heading">
      <motion.div initial={{opacity:0,y:26}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.25}} transition={{duration:.9,ease}}>
        <div className="eyebrow"><span/> EXPLORE ARYHILLS</div>
        <h2>Find your place<br/><em>on the hill.</em></h2>
      </motion.div>
      <motion.p initial={{opacity:0,y:18}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.85,delay:.12,ease}}>
        From quiet rooms to lively gatherings, discover the spaces that make Aryhills feel like its own little world.
      </motion.p>
    </div>
    <div className="ary-explore-grid">
      {spaces.map((space,index)=><motion.a
        href={`#gallery-collection-${space.galleryIndex}`}
        key={space.title}
        className={`ary-explore-card ${space.className||''}`}
        initial={{opacity:0,y:42,scale:.975,filter:"blur(5px)"}}
        whileInView={{opacity:1,y:0,scale:1,filter:"blur(0px)"}}
        viewport={{once:true,amount:.12}}
        whileHover={{y:-7}} whileTap={{scale:.99}}
        transition={{duration:1.05,delay:(index%3)*.11,ease}}
      >
        <img src={space.image} alt={`Aryhills ${space.title}`} loading={index<4?'eager':'lazy'} decoding="async"/>
        <span className="ary-explore-card-shade"/>
        <span className="ary-explore-card-copy"><small>{space.note}</small><strong>{space.title}</strong></span>
        <span className="ary-explore-card-arrow"><ArrowUpRight size={18}/></span>
      </motion.a>)}
    </div>
  </section>;
}
