insert into public.room_types (name, description, base_rate, max_occupancy, amenities, is_active)
values
 ('Standard Room','A refined classic room with complimentary breakfast, calm interiors and pool access.',32750,2,array['Complimentary breakfast','Pool access'],true),
 ('Classic Deluxe Room','A more spacious classic room with softer finishes and the full breakfast inclusion.',37250,2,array['Complimentary breakfast','Pool access'],true),
 ('Classic Executive Room','An executive-tier classic room designed for longer, more productive stays.',41500,2,array['Complimentary breakfast','Pool access'],true),
 ('Classic Private Suite','A private suite in the classic collection with a separate sitting area.',57500,2,array['Complimentary breakfast','Pool access'],true),
 ('Luxury Executive','The entry point to the Luxury collection, with elevated finishes and generous space.',65000,2,array['Breakfast','Wi-Fi','Pool access'],true),
 ('Luxury Royal Executive','A refined step up from Luxury Executive, with more room and richer finishes.',70000,2,array['Breakfast','Wi-Fi','Pool access'],true),
 ('Luxury Apartment','A luxury apartment with breakfast, Wi-Fi, pool access and kitchen items on request.',90000,2,array['Breakfast','Wi-Fi','Pool access','Kitchen items on request'],true),
 ('Luxury Private Suite','A private suite in the luxury tier with a distinct sitting area and refined comfort throughout.',120000,2,array['Breakfast','Wi-Fi','Pool access'],true),
 ('Luxury Ambassadorial Suite','Our flagship ambassadorial suite, the most spacious in the Luxury tier.',130000,2,array['Breakfast','Wi-Fi','Pool access'],true),
 ('Exclusive Deluxe Room','A deluxe room in our Exclusive collection, with premium finishes throughout.',55000,2,array['Breakfast','Wi-Fi','Pool access'],true),
 ('Tower Studio Apartment','A studio apartment in the Aryhills Tower with pool access at the main hotel. Occupancy must be confirmed with the hotel.',43500,null,array['Pool access at main hotel'],true),
 ('Tower Two-Bedroom Apartment · Mini Lounge','A two-bedroom tower apartment with a mini lounge, well-suited to small families. Occupancy must be confirmed with the hotel.',90000,null,array[]::text[],true),
 ('Tower Two-Bedroom Apartment · Living Room','A two-bedroom tower apartment with a full living room for longer, more settled stays. Occupancy must be confirmed with the hotel.',110000,null,array[]::text[],true)
on conflict (name) do update set
 description=excluded.description,
 base_rate=excluded.base_rate,
 max_occupancy=excluded.max_occupancy,
 amenities=excluded.amenities,
 is_active=true;
