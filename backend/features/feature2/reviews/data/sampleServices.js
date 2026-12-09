/**
 * SAMPLE tourism services used to seed `f2_tourism_services` (generic, unnamed
 * operators — not real businesses). Contact numbers intentionally left blank.
 * Replace or extend with real, verified services before real-world use.
 * Cover photos reuse the beach/attraction photos from the shared seedLocations.js.
 */
const SAMPLE_SERVICES = [
  { slug: 'laboni-surf-school', coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=85', name: 'Laboni Point Surf School', serviceType: 'SURF_SCHOOL', area: 'Laboni Point', priceRange: '৳1,500–3,000 per lesson', shortDescription: 'Beginner surf lessons with boards and rash guards provided.' },
  { slug: 'sugandha-jet-ski-rental', coverImage: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1200&q=85', name: 'Sugandha Jet Ski Rides', serviceType: 'WATER_SPORTS', area: 'Sugandha Point', priceRange: '৳500–1,500 per ride', shortDescription: 'Short guided jet-ski rides along the shoreline, life jackets included.' },
  { slug: 'kolatoli-parasailing', coverImage: 'https://images.unsplash.com/photo-1455729552865-3658a5d39692?w=1200&q=85', name: 'Kolatoli Parasailing', serviceType: 'WATER_SPORTS', area: 'Kolatoli – Marine Drive', priceRange: '৳2,000–3,500 per flight', shortDescription: 'Boat-towed parasailing flights over the bay in calm weather.' },
  { slug: 'maheshkhali-speedboat', coverImage: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=85', name: 'Maheshkhali Speedboat Service', serviceType: 'BOAT_SERVICE', area: '6 No. Jetty (Kasturi Ghat)', priceRange: '৳75–150 per seat', shortDescription: 'Speedboat crossing from the town jetty to Maheshkhali Island.' },
  { slug: 'saint-martin-ship-service', coverImage: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1200&q=85', name: "Saint Martin's Ship Service", serviceType: 'BOAT_SERVICE', area: 'Cox\'s Bazar / Teknaf jetty', priceRange: '৳1,500–5,000 return', shortDescription: "Seasonal passenger ships to Saint Martin's Island (Nov–Mar)." },
  { slug: 'marine-drive-day-tour', coverImage: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=85', name: 'Marine Drive Day Tour', serviceType: 'TOUR_OPERATOR', area: 'Kolatoli → Himchari → Inani', priceRange: '৳800–2,500 per person', shortDescription: 'Guided day trip by jeep or microbus along the Marine Drive with stops.' },
  { slug: 'sonadia-camping-tour', coverImage: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1200&q=85', name: 'Sonadia Island Camping Tour', serviceType: 'TOUR_OPERATOR', area: 'Sonadia Island', priceRange: '৳1,500–3,500 per person', shortDescription: 'Group boat trip with lunch and optional overnight beach camping.' },
  { slug: 'licensed-beach-guide', coverImage: 'https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=1200&q=85', name: 'Licensed Beach Guide', serviceType: 'TOUR_GUIDE', area: "Cox's Bazar", priceRange: '৳1,000–2,000 per day', shortDescription: 'Local guide for beaches, markets and Ramu temples.' },
  { slug: 'beach-photographer', coverImage: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1200&q=85', name: 'Beach Photographers', serviceType: 'PHOTOGRAPHY', area: 'Laboni & Sugandha Point', priceRange: '৳10–30 per photo', shortDescription: 'On-the-spot beach photos printed or sent to your phone.' },
  { slug: 'beach-easy-bike', coverImage: 'https://images.unsplash.com/photo-1455729552865-3658a5d39692?w=1200&q=85', name: 'Easy-bike & Tomtom Rides', serviceType: 'TRANSPORT', area: "Cox's Bazar town & Kolatoli", priceRange: '৳30–200 per trip', shortDescription: 'Battery rickshaws (easy-bikes) between hotels and beach points.' }
];

export default SAMPLE_SERVICES;
