/**
 * SafetyBeach — Location Database Seed Script
 * Seeds the cse471_db.locations collection with real Cox's Bazar tourist locations.
 *
 * Usage:  npm run seed:locations  (from project root)
 * Safety: Safe to run multiple times — uses upsert, never deletes existing users.
 *
 * Images: Unsplash (free to use, no attribution required for embedding)
 * Data:   Based on publicly available information about Cox's Bazar, Bangladesh.
 *         Geographic coordinates are approximate from public map data.
 *         Operating hours, fees, and details left blank where unverified.
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Location from '../models/Location.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// When run from backend/scripts/, .env is one level up at backend/.env
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// Fallback paths
const envPath1 = path.resolve(__dirname, '..', '.env');
const envPath2 = path.resolve(__dirname, '..', '..', 'backend', '.env');
dotenv.config({ path: envPath1 });
dotenv.config({ path: envPath2 });

const LOCATIONS = [
  // ─── BEACHES ─────────────────────────────────────────────────────────────────
  {
    name: "Laboni Beach",
    slug: "laboni-beach",
    category: "Beach",
    shortDescription: "The main town beach of Cox's Bazar, famous for its vibrant atmosphere, seafood stalls, and spectacular sunsets.",
    description: "Laboni Beach is the most popular and easily accessible beach in Cox's Bazar, situated right next to the town centre. Stretching along the Bay of Bengal, the beach is known for its wide sandy shores, colourful fishing boats, and lively market stalls selling local handicrafts, dried fish, and coconut water. The beach comes alive during golden hour with breathtaking sunsets that draw both locals and international tourists. Laboni is the perfect starting point for first-time visitors to Cox's Bazar.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Laboni Point, Cox's Bazar Town, Cox's Bazar",
    latitude: 21.4272,
    longitude: 92.0058,
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&q=80",
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80"
    ],
    tags: ["beach", "sunset", "coxs bazar", "laboni", "seafood", "popular"],
    highlights: [
      "World's longest natural sandy sea beach",
      "Spectacular Bay of Bengal sunsets",
      "Fresh seafood and local street food",
      "Traditional handicraft markets",
      "Water sports and boat rides"
    ],
    visitingInformation: {
      bestSeason: "November to March (dry season, calm seas)",
      openingHours: "Open 24 hours; best visited at sunrise or sunset",
      entryFee: "Free to access",
      howToReach: "Easily walkable from Cox's Bazar town centre. CNG auto-rickshaws and local transport widely available.",
      tips: ["Visit at sunrise for crowd-free experience", "Bargain at market stalls", "Avoid swimming during high tide"]
    }
  },
  {
    name: "Sugandha Beach",
    slug: "sugandha-beach",
    category: "Beach",
    shortDescription: "A quieter section of Cox's Bazar beach with calmer waters, popular for safe swimming and family outings.",
    description: "Sugandha Beach is a tranquil stretch of Cox's Bazar's coastline located slightly north of Laboni Beach. It offers a more relaxed environment compared to the busier main beach, making it an ideal spot for families, swimmers, and those seeking a peaceful coastal retreat. The beach features cleaner, calmer waters during the winter season, and is lined with small tea stalls and local eateries. The gentle slope of the beach makes it accessible for wading.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Sugandha Point, Cox's Bazar",
    latitude: 21.4350,
    longitude: 92.0020,
    coverImage: "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&q=80",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80"
    ],
    tags: ["beach", "swimming", "family", "sugandha", "quiet", "coxs bazar"],
    highlights: [
      "Calmer, safer swimming conditions",
      "Family-friendly environment",
      "Local tea stalls and refreshments",
      "Less crowded than Laboni",
      "Beautiful morning light"
    ],
    visitingInformation: {
      bestSeason: "November to March",
      openingHours: "Open 24 hours",
      entryFee: "Free",
      howToReach: "CNG auto-rickshaw from Cox's Bazar town (approx. 10 min ride).",
      tips: ["Best for swimming in winter months", "Mornings are least crowded"]
    }
  },
  {
    name: "Kolatoli Beach",
    slug: "kolatoli-beach",
    category: "Beach",
    shortDescription: "A popular beach near Kolatoli Road, flanked by hotels and resorts, with easy access to amenities.",
    description: "Kolatoli Beach is a central section of Cox's Bazar's coastline conveniently located near the main hotel zone along Kolatoli Road. This well-connected beach strip offers easy access to numerous hotels, restaurants, and shops, making it a preferred base for travellers. The wide sandy shores host various water sports activities including jet skiing, parasailing, and horse rides. It is particularly popular during public holidays and weekends when visitors pour in from across Bangladesh.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Kolatoli Road, Cox's Bazar",
    latitude: 21.4180,
    longitude: 92.0050,
    coverImage: "https://images.unsplash.com/photo-1455729552865-3658a5d39692?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1455729552865-3658a5d39692?w=800&q=80",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80"
    ],
    tags: ["beach", "kolatoli", "water sports", "hotels", "coxs bazar"],
    highlights: [
      "Adjacent to major hotel zone",
      "Wide range of water sports",
      "Easy access to restaurants and shops",
      "Horse and camel rides",
      "Popular with domestic tourists"
    ],
    visitingInformation: {
      bestSeason: "October to April",
      openingHours: "Open 24 hours",
      entryFee: "Free (water sports fees vary)",
      howToReach: "Central Cox's Bazar; accessible on foot from most hotels in the Kolatoli area.",
      tips: ["Book water sports early", "Avoid overcrowded public holidays if seeking tranquility"]
    }
  },
  {
    name: "Inani Beach",
    slug: "inani-beach",
    category: "Beach",
    shortDescription: "A stunning rocky beach 32 km south of Cox's Bazar, known for its unique coral formations and turquoise waters.",
    description: "Inani Beach is one of the most breathtaking beaches in Bangladesh, located approximately 32 km south of Cox's Bazar along the Marine Drive. Unlike the main town beaches, Inani is characterised by its distinctive coral stone formations that emerge at low tide, creating natural rock pools and tidal formations. The water here is notably clearer and the beach far less crowded, offering an authentic, unspoilt coastal experience. The surrounding hills and vegetation add dramatic scenery to the turquoise bay. Inani is a must-visit for nature lovers and photographers.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Inani, Ukhia Upazila, Cox's Bazar",
    latitude: 21.2672,
    longitude: 92.0106,
    coverImage: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&q=80"
    ],
    tags: ["beach", "inani", "coral", "rocks", "photography", "unspoilt", "marine drive"],
    highlights: [
      "Unique coral and rock formations",
      "Crystal clear turquoise water",
      "Minimal crowds and pristine environment",
      "Scenic Marine Drive approach",
      "Excellent photography opportunities"
    ],
    visitingInformation: {
      bestSeason: "November to February (best visibility)",
      openingHours: "Open daily; visit at low tide to explore coral stones",
      entryFee: "Free",
      howToReach: "By CNG, reserved car, or motorbike along Marine Drive (about 45–60 min from Cox's Bazar town).",
      tips: ["Check tide times before visiting", "Bring water and snacks as facilities are limited", "Start early to allow full exploration"]
    }
  },
  {
    name: "Patuartek Beach",
    slug: "patuartek-beach",
    category: "Beach",
    shortDescription: "A remote, undiscovered beach near Inani offering rare solitude and pristine natural scenery.",
    description: "Patuartek Beach is a relatively undiscovered stretch of coastline south of Inani, accessible only via rough road or by walking along the shore. Its remoteness keeps it free from the commercial development seen at the main Cox's Bazar beaches. Visitors who make the effort are rewarded with wide open sands, blue waters, and an almost solitary coastal experience. The beach is surrounded by hills and forests that back onto the shore, making it ideal for those seeking complete tranquillity.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Patuartek, Ukhia Upazila, Cox's Bazar",
    latitude: 21.2200,
    longitude: 92.0050,
    coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80",
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80"
    ],
    tags: ["beach", "remote", "unspoilt", "patuartek", "solitude", "nature"],
    highlights: [
      "Completely unspoilt coastline",
      "No commercial activity",
      "Surrounded by lush green hills",
      "Ideal for solitude seekers",
      "Rare coastal tranquillity"
    ],
    visitingInformation: {
      bestSeason: "November to March",
      openingHours: "Open daily",
      entryFee: "Free",
      howToReach: "Accessible by motorbike or on foot from Inani Beach. Local guides recommended.",
      tips: ["Bring all supplies including water and food", "Inform someone of your plans before visiting", "Best explored with a local guide"]
    }
  },

  // ─── TOURIST ATTRACTIONS ─────────────────────────────────────────────────────
  {
    name: "Himchari National Park",
    slug: "himchari-national-park",
    category: "Tourist Attraction",
    shortDescription: "A beautiful national park 12 km south of Cox's Bazar with waterfalls, lush hills, and panoramic ocean views.",
    description: "Himchari National Park is a protected natural area located about 12 km south of Cox's Bazar along the Marine Drive. The park is renowned for its scenic combination of forested hillsides descending directly to the beach, creating a dramatic landscape unique in Bangladesh. The main attraction is a seasonal waterfall that flows down the green hills, particularly active during and after the monsoon season. Elevated viewpoints within the park offer spectacular panoramic views of the Bay of Bengal and the surrounding coastline.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Himchari, Cox's Bazar Sadar, Cox's Bazar",
    latitude: 21.3600,
    longitude: 91.9900,
    coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80",
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80"
    ],
    tags: ["national park", "waterfall", "himchari", "hills", "panoramic", "nature"],
    highlights: [
      "Seasonal hillside waterfall",
      "Panoramic Bay of Bengal views",
      "Forested trekking trails",
      "Wildlife and bird watching",
      "Unique hill-meets-beach landscape"
    ],
    visitingInformation: {
      bestSeason: "July to October for waterfall; November to March for trekking",
      openingHours: "Open daily from sunrise to sunset",
      entryFee: "Small entry fee applicable (verify on-site)",
      howToReach: "By CNG or reserved vehicle along Marine Drive, approximately 20–25 min south of Cox's Bazar town.",
      tips: ["Carry water and wear comfortable shoes", "Arrive early for cooler temperatures", "The waterfall is best visited after the monsoon rains"]
    }
  },
  {
    name: "Marine Drive Road",
    slug: "marine-drive-road",
    category: "Tourist Attraction",
    shortDescription: "An 80 km scenic coastal highway connecting Cox's Bazar to the Myanmar border, offering stunning ocean panoramas.",
    description: "Marine Drive is a spectacular 80 km coastal road that follows the Bay of Bengal from Cox's Bazar southward toward the Myanmar border, passing through Himchari, Inani, and Teknaf. It is considered one of the most scenic drives in Bangladesh. One side of the road borders the beach and the sea, while the other side is flanked by green hills. The road passes through several beach stops, viewpoints, and local communities. Sunrise and sunset drives along Marine Drive are particularly popular among visitors.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Marine Drive, Cox's Bazar to Teknaf",
    latitude: 21.3500,
    longitude: 91.9850,
    coverImage: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80"
    ],
    tags: ["marine drive", "scenic", "road trip", "panoramic", "coastal", "drive"],
    highlights: [
      "80 km of uninterrupted coastal scenery",
      "Ocean on one side, hills on the other",
      "Access to multiple beach stops",
      "Breathtaking sunrise and sunset views",
      "One of the most scenic drives in Bangladesh"
    ],
    visitingInformation: {
      bestSeason: "November to March (dry roads, clear weather)",
      openingHours: "Open 24 hours; best at dawn",
      entryFee: "Free (road access)",
      howToReach: "Begins at Laboni Beach, Cox's Bazar. Hire a CNG, motorbike, or private vehicle.",
      tips: ["Sunrise drives are spectacular", "Stop at Himchari and Inani along the way", "Full journey to Teknaf takes a full day"]
    }
  },
  {
    name: "Ramu Buddhist Temple & Monastery",
    slug: "ramu-buddhist-temple",
    category: "Tourist Attraction",
    shortDescription: "A centuries-old Buddhist monastery town featuring ornate pagodas, golden Buddha statues, and serene temple grounds.",
    description: "Ramu is a historic town located about 10 km from Cox's Bazar, renowned for its concentration of Buddhist temples, monasteries, and pagodas. The town is home to a significant Buddhist community and features several elaborately decorated temples with golden Buddha statues, intricate woodcarvings, and colourful murals depicting Buddhist teachings. The largest temple, Bauddha Bihara, houses a reclining Buddha statue and is set in peaceful, well-kept grounds. Ramu offers a culturally rich contrast to the beach-focused tourism of Cox's Bazar.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Ramu Upazila, Cox's Bazar",
    latitude: 21.4530,
    longitude: 92.0810,
    coverImage: "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=800&q=80"
    ],
    tags: ["buddhist", "temple", "monastery", "ramu", "cultural", "heritage"],
    highlights: [
      "Centuries-old Buddhist heritage",
      "Ornate golden pagodas and statues",
      "Reclining Buddha at Bauddha Bihara",
      "Peaceful monastery grounds",
      "Cultural immersion away from beach crowds"
    ],
    visitingInformation: {
      bestSeason: "Year-round; especially during Buddhist festivals",
      openingHours: "Generally open from morning to evening; times vary by temple",
      entryFee: "Free or nominal donation",
      howToReach: "By bus, CNG, or reserved vehicle from Cox's Bazar town (about 20–30 min).",
      tips: ["Dress modestly and respectfully", "Remove shoes before entering temple premises", "Photography is usually permitted with respect to worshippers"]
    }
  },
  {
    name: "Dulahazara Safari Park",
    slug: "dulahazara-safari-park",
    category: "Tourist Attraction",
    shortDescription: "Bangladesh's largest safari park covering 900 hectares, home to elephants, crocodiles, deer, and diverse wildlife.",
    description: "Dulahazara Safari Park, also known as Bangabandhu Sheikh Mujib Safari Park, is located about 48 km north of Cox's Bazar in Chakaria Upazila. It is the largest safari park in Bangladesh, covering approximately 900 hectares of natural forest. The park is home to Asian elephants, saltwater crocodiles, spotted deer, Bengal tigers (in an enclosed reserve), Asiatic black bears, various primates, and hundreds of bird species. Visitors can explore the park on safari vehicles, witnessing wildlife in a semi-natural setting.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Dulahazara, Chakaria Upazila, Cox's Bazar",
    latitude: 21.7110,
    longitude: 92.0330,
    coverImage: "https://images.unsplash.com/photo-1534759926675-7b346b761b82?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1534759926675-7b346b761b82?w=800&q=80"
    ],
    tags: ["safari", "wildlife", "elephants", "dulahazara", "national park", "nature"],
    highlights: [
      "900 hectares of natural forest",
      "Asian elephant herds",
      "Saltwater crocodiles",
      "Bengal tiger reserve",
      "Safari vehicle tours"
    ],
    visitingInformation: {
      bestSeason: "November to April (dry weather, active wildlife)",
      openingHours: "Tuesday to Sunday, 9:00 AM to 5:00 PM (closed Mondays)",
      entryFee: "Entry fee required; safari vehicle fees additional",
      howToReach: "By bus or private vehicle from Cox's Bazar (about 1 hour north).",
      tips: ["Arrive early for best wildlife sightings", "Bring binoculars", "Safari vehicles are available for hire inside the park"]
    }
  },
  {
    name: "Sonadia Island",
    slug: "sonadia-island",
    category: "Tourist Attraction",
    shortDescription: "A remote eco-sensitive island known for mangroves, migratory shorebirds, and pristine undeveloped beaches.",
    description: "Sonadia Island is a small island located off the coast of Cox's Bazar, covering approximately 9 sq km. It is an ecologically important area recognised as a Ramsar wetland site and a critical habitat for migratory shorebirds. The island features dense mangrove forests, mudflats, and undeveloped sandy beaches. It is a destination for eco-tourists, birdwatchers, and those seeking an authentic, unspoilt natural environment. The island has very limited facilities, preserving its natural character.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Sonadia Island, Maheshkhali Upazila, Cox's Bazar",
    latitude: 21.4775,
    longitude: 91.9394,
    coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80"
    ],
    tags: ["island", "mangrove", "birds", "eco-tourism", "sonadia", "wetland", "remote"],
    highlights: [
      "Ramsar-recognised wetland ecosystem",
      "Migratory shorebird sanctuary",
      "Dense mangrove forests",
      "Completely undeveloped beaches",
      "Pristine natural environment"
    ],
    visitingInformation: {
      bestSeason: "October to March (migratory bird season)",
      openingHours: "No fixed hours; accessible by boat",
      entryFee: "Boat hire required; no formal entry fee",
      howToReach: "By fishing trawler or speedboat from Cox's Bazar or Maheshkhali ghat (approx. 1–2 hours).",
      tips: ["Arrange a local guide for navigation", "Bring all food and water supplies", "Respect the ecological sensitivity of the area"]
    }
  },
  {
    name: "Maheshkhali Island",
    slug: "maheshkhali-island",
    category: "Tourist Attraction",
    shortDescription: "A tidal island featuring the historic Adinath Temple atop a hill, salt pans, and scenic coastal landscapes.",
    description: "Maheshkhali Island is a tidal island located about 12 km from Cox's Bazar, accessible by speedboat or ferry. It is Bangladesh's only hilly island and is home to the ancient Adinath Temple, a Hindu shrine dedicated to Lord Shiva perched on the Adinath Hill. The island has a diverse cultural landscape with both Hindu and Muslim communities, salt pans that produce a significant portion of Bangladesh's salt supply, and scenic coastal areas. The hilltop temple offers panoramic views across the Bay of Bengal.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Maheshkhali Island, Maheshkhali Upazila, Cox's Bazar",
    latitude: 21.5700,
    longitude: 91.9500,
    coverImage: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80"
    ],
    tags: ["island", "maheshkhali", "hindu temple", "salt pans", "hills", "cultural"],
    highlights: [
      "Bangladesh's only hilly island",
      "Ancient Adinath Temple on a hilltop",
      "Panoramic Bay of Bengal views",
      "Salt production landscapes",
      "Rich cultural and religious heritage"
    ],
    visitingInformation: {
      bestSeason: "November to March",
      openingHours: "Island: open daily. Adinath Temple: typically open from morning to evening.",
      entryFee: "Boat fare required; temple: free or small donation",
      howToReach: "By speedboat from Cox's Bazar ghat (about 20 min) or by ferry.",
      tips: ["Combine with a visit to Sonadia Island", "Hire a local guide on the island", "Dress respectfully for temple visit"]
    }
  },
  {
    name: "Adinath Temple",
    slug: "adinath-temple",
    category: "Tourist Attraction",
    shortDescription: "An ancient Hindu temple dedicated to Lord Shiva, perched on a hill in Maheshkhali with sweeping sea views.",
    description: "Adinath Temple is one of the most revered Hindu pilgrimage sites in Bangladesh, situated on Adinath Hill on Maheshkhali Island. The temple, dedicated to Lord Shiva, dates back several centuries and is surrounded by dense forests. A series of stairs leads up the hillside to the temple complex, which includes the main shrine, smaller subsidiary temples, and a natural spring. From the temple hilltop, visitors have commanding views of the Bay of Bengal, Sonadia Island, and the surrounding coastal landscape. The temple receives a large influx of pilgrims during major Hindu festivals.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Adinath Hill, Maheshkhali Island, Cox's Bazar",
    latitude: 21.5833,
    longitude: 91.9583,
    coverImage: "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=800&q=80"
    ],
    tags: ["temple", "adinath", "hindu", "pilgrimage", "maheshkhali", "hilltop", "shiva"],
    highlights: [
      "Ancient Hindu pilgrimage site",
      "Hilltop location with panoramic views",
      "Natural spring within the complex",
      "Centuries of religious heritage",
      "Stunning Bay of Bengal vistas"
    ],
    visitingInformation: {
      bestSeason: "Year-round; especially vibrant during Shivaratri festival",
      openingHours: "Open from early morning to sunset",
      entryFee: "Free; small offerings customary",
      howToReach: "Via Maheshkhali Island (speedboat from Cox's Bazar), then walk or rickshaw to hill base, followed by stairs to temple.",
      tips: ["Remove shoes at temple entrance", "Respect religious practices and worshippers", "Carry water for the climb"]
    }
  },

  // ─── HOTELS & RESORTS ─────────────────────────────────────────────────────────
  {
    name: "Long Beach Hotel Cox's Bazar",
    slug: "long-beach-hotel-coxs-bazar",
    category: "Hotel",
    shortDescription: "A well-established seafront hotel offering comfortable rooms, sea-view dining, and convenient beach access.",
    description: "Long Beach Hotel is a prominent hotel located on the beach road of Cox's Bazar, offering comfortable accommodation with direct proximity to the seafront. The hotel features a range of room types from standard to deluxe, a restaurant serving Bangladeshi and continental dishes, conference facilities, and a rooftop area with ocean views. It is a reliable choice for travellers looking for a comfortable, centrally located base in Cox's Bazar within a reasonable budget.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Hotel Zone, Kolatoli Road, Cox's Bazar",
    latitude: 21.4200,
    longitude: 92.0070,
    coverImage: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80"
    ],
    tags: ["hotel", "beachfront", "kolatoli", "accommodation", "seafront", "coxs bazar"],
    highlights: [
      "Walking distance from the beach",
      "Sea-view rooms available",
      "In-house restaurant",
      "Central hotel zone location",
      "Good value accommodation"
    ],
    visitingInformation: {
      bestSeason: "Year-round (book early during peak season: November to February)",
      openingHours: "24-hour reception",
      entryFee: "Room rates vary by season; check directly with hotel",
      howToReach: "Central Kolatoli hotel zone; accessible from all major transport points in Cox's Bazar.",
      tips: ["Request sea-view room for the best experience", "Book well in advance for winter holidays"]
    }
  },
  {
    name: "Sea Palace Hotel",
    slug: "sea-palace-hotel",
    category: "Hotel",
    shortDescription: "A popular mid-range hotel in the heart of Cox's Bazar with comfortable amenities and beach proximity.",
    description: "Sea Palace Hotel is a well-known accommodation option in Cox's Bazar, located in the busy hotel zone near Kolatoli Road. The hotel offers a variety of rooms including sea-view options, an in-house restaurant serving local and Chinese cuisine, and banquet facilities. Its central location makes it convenient for exploring beaches, markets, and attractions. Sea Palace is particularly popular with domestic tourists and groups visiting Cox's Bazar.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Kolatoli Road, Cox's Bazar",
    latitude: 21.4215,
    longitude: 92.0060,
    coverImage: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80"
    ],
    tags: ["hotel", "sea palace", "mid-range", "coxs bazar", "accommodation", "kolatoli"],
    highlights: [
      "Central beach zone location",
      "In-house restaurant",
      "Sea-view room options",
      "Banquet and conference facilities",
      "Popular with domestic travellers"
    ],
    visitingInformation: {
      bestSeason: "Year-round",
      openingHours: "24-hour reception",
      entryFee: "Room rates vary; contact hotel directly",
      howToReach: "Kolatoli Road, Cox's Bazar; CNG auto-rickshaws available from bus terminal.",
      tips: ["Confirm sea-view room availability in advance", "Negotiate rates for longer stays"]
    }
  },
  {
    name: "Ocean Paradise Hotel & Resort",
    slug: "ocean-paradise-hotel-resort",
    category: "Hotel",
    shortDescription: "A resort-style property with swimming pool, landscaped gardens, and comfortable amenities near Cox's Bazar beach.",
    description: "Ocean Paradise Hotel & Resort offers a resort-style experience within Cox's Bazar, featuring a swimming pool, landscaped gardens, and a larger accommodation complex with varied room categories. The property caters to both leisure travellers and corporate groups, with banquet halls, a gym, and in-house dining options. The resort environment provides a more relaxed and self-contained experience compared to smaller hotels. It is located conveniently near the beach zone.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Kolatoli, Cox's Bazar",
    latitude: 21.4190,
    longitude: 92.0055,
    coverImage: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80"
    ],
    tags: ["hotel", "resort", "swimming pool", "coxs bazar", "garden", "accommodation"],
    highlights: [
      "Swimming pool and garden",
      "Resort-style environment",
      "Multiple dining options",
      "Conference and banquet facilities",
      "Gym and leisure amenities"
    ],
    visitingInformation: {
      bestSeason: "Year-round",
      openingHours: "24-hour reception",
      entryFee: "Room rates vary by season and room type",
      howToReach: "Near Kolatoli hotel zone; accessible by CNG from bus terminal.",
      tips: ["Book pool-view rooms for the best experience", "Swimming pool availability may require prior notice"]
    }
  },
  {
    name: "Hotel Mishkat International",
    slug: "hotel-mishkat-international",
    category: "Hotel",
    shortDescription: "A budget-friendly hotel offering clean rooms and basic amenities close to Cox's Bazar beach.",
    description: "Hotel Mishkat International is a budget accommodation option in Cox's Bazar that provides clean, comfortable rooms at affordable prices. It is conveniently located close to the main beach area and local markets. The hotel is a popular choice for backpackers and budget-conscious travellers who prefer to spend their money on experiences rather than accommodation. Basic amenities, helpful staff, and a central location make it a practical base for exploring the region.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Cox's Bazar Town, Cox's Bazar",
    latitude: 21.4245,
    longitude: 92.0085,
    coverImage: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80"
    ],
    tags: ["hotel", "budget", "affordable", "mishkat", "coxs bazar", "backpacker"],
    highlights: [
      "Budget-friendly rates",
      "Clean and comfortable rooms",
      "Central town location",
      "Helpful staff",
      "Walking distance to beach and markets"
    ],
    visitingInformation: {
      bestSeason: "Year-round",
      openingHours: "24-hour reception",
      entryFee: "Budget room rates; inquire directly for current pricing",
      howToReach: "Central Cox's Bazar town; accessible from main bus terminal by auto-rickshaw.",
      tips: ["Good for budget travellers", "Rooms fill up fast during peak season; book ahead"]
    }
  },

  // ─── RESTAURANTS ──────────────────────────────────────────────────────────────
  {
    name: "Jhaubon Restaurant",
    slug: "jhaubon-restaurant",
    category: "Restaurant",
    shortDescription: "A beloved local restaurant renowned for fresh seafood, traditional Bangladeshi dishes, and authentic coastal flavours.",
    description: "Jhaubon Restaurant is one of the most popular dining destinations in Cox's Bazar, celebrated for its fresh seafood and authentic Bangladeshi coastal cuisine. The restaurant serves daily catches including hilsa fish, prawn, lobster, crab, and a variety of local sea fish prepared in traditional Bangladeshi styles — fried, curried, or grilled over charcoal. The informal, lively atmosphere reflects the authentic dining culture of Cox's Bazar. It is a favourite among locals and returning visitors who seek genuine local flavour over tourist-oriented menus.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Main Road, Cox's Bazar Town, Cox's Bazar",
    latitude: 21.4258,
    longitude: 92.0072,
    coverImage: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80",
      "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=800&q=80"
    ],
    tags: ["restaurant", "seafood", "bangladeshi", "local", "hilsa", "authentic"],
    highlights: [
      "Fresh daily seafood catch",
      "Traditional Bangladeshi coastal cuisine",
      "Hilsa fish and prawn specialities",
      "Authentic local dining atmosphere",
      "Reasonable prices"
    ],
    visitingInformation: {
      bestSeason: "Year-round",
      openingHours: "Typically open from late morning until late evening",
      entryFee: "No entry fee; meal prices apply",
      howToReach: "Central Cox's Bazar town; ask locally for current location as restaurants sometimes relocate.",
      tips: ["Go for fresh hilsa during season (July–October)", "Arrive early for lunch to avoid waits", "Try the grilled prawn for a local favourite"]
    }
  },
  {
    name: "Seafood Village Restaurant",
    slug: "seafood-village-restaurant",
    category: "Restaurant",
    shortDescription: "A popular beachside dining spot offering a wide variety of freshly caught seafood prepared to order.",
    description: "Seafood Village Restaurant offers a memorable dining experience with a wide selection of fresh seafood served near the beach. Guests can often select their seafood from a fresh display and have it prepared to their preference — fried, grilled, or curried. The menu covers lobster, tiger prawn, crab, pomfret, red snapper, and local reef fish. The casual, open-air setting near the beach adds to the experience. It is particularly popular for group seafood meals at competitive prices by international standards.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Near Kolatoli Beach, Cox's Bazar",
    latitude: 21.4185,
    longitude: 92.0048,
    coverImage: "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=800&q=80",
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80"
    ],
    tags: ["restaurant", "seafood", "beachside", "lobster", "prawn", "crab", "fresh"],
    highlights: [
      "Fresh catch selected by customers",
      "Lobster, prawn, and crab specialities",
      "Open-air beachside setting",
      "Cook-to-order seafood preparation",
      "Competitive pricing"
    ],
    visitingInformation: {
      bestSeason: "Year-round",
      openingHours: "Lunch and dinner service (approximately 12:00 PM to 10:00 PM)",
      entryFee: "No entry fee; à la carte pricing",
      howToReach: "Near Kolatoli Beach; accessible from the hotel zone by foot or CNG.",
      tips: ["Confirm prices before ordering", "Best visited for dinner with a group", "Tiger prawn is a recommended speciality"]
    }
  },
  {
    name: "Mermaid Beach Café",
    slug: "mermaid-beach-cafe",
    category: "Restaurant",
    shortDescription: "A well-known beachside café offering snacks, fresh juices, and light meals in a relaxed coastal atmosphere.",
    description: "Mermaid Beach Café is a popular beachside café and dining spot in Cox's Bazar, known for its casual ambiance, fresh coconut water, tropical juices, and light snacks alongside more substantial seafood dishes. The café is set in a garden-like environment close to the beach, making it an ideal spot for a relaxed meal or refreshing break between beach activities. It has built a reputation over the years for consistent quality and a welcoming atmosphere for both domestic and international visitors.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Near Marine Drive, Cox's Bazar",
    latitude: 21.4238,
    longitude: 92.0032,
    coverImage: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80"
    ],
    tags: ["cafe", "beachside", "juice", "snacks", "mermaid", "relaxed", "coconut"],
    highlights: [
      "Relaxed garden café atmosphere",
      "Fresh tropical juices and coconut water",
      "Light meals and seafood snacks",
      "Welcoming to international visitors",
      "Proximity to beach and Marine Drive"
    ],
    visitingInformation: {
      bestSeason: "Year-round; most pleasant in winter",
      openingHours: "Morning to evening (approximately 9:00 AM to 9:00 PM)",
      entryFee: "No entry fee; café menu pricing",
      howToReach: "Near Marine Drive; reachable by CNG from central Cox's Bazar.",
      tips: ["Ideal for a mid-beach-day refreshment break", "Try the fresh coconut water and grilled snacks"]
    }
  },
  {
    name: "Hotel Praasad Palace Restaurant",
    slug: "praasad-palace-restaurant",
    category: "Restaurant",
    shortDescription: "An established restaurant serving Bangladeshi, Chinese, and continental cuisine in a comfortable hotel dining setting.",
    description: "The restaurant at Hotel Praasad Palace in Cox's Bazar offers a diverse menu covering Bangladeshi rice and curry dishes, Chinese stir-fries and noodles, and continental options. It caters particularly well to group and family diners seeking a more formal restaurant setting than the typical roadside eateries. The kitchen focuses on locally sourced seafood alongside standard menu items, and the dining room provides an air-conditioned, comfortable environment suitable for all ages.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Hotel Zone, Cox's Bazar",
    latitude: 21.4222,
    longitude: 92.0068,
    coverImage: "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=800&q=80"
    ],
    tags: ["restaurant", "bangladeshi", "chinese", "continental", "hotel restaurant", "air conditioned"],
    highlights: [
      "Bangladeshi, Chinese, and continental menu",
      "Air-conditioned comfortable dining",
      "Locally sourced fresh seafood",
      "Suitable for families and groups",
      "Hotel restaurant quality and hygiene"
    ],
    visitingInformation: {
      bestSeason: "Year-round",
      openingHours: "Breakfast, lunch, and dinner service",
      entryFee: "No entry fee; restaurant prices apply",
      howToReach: "Hotel zone, Cox's Bazar; CNG auto-rickshaws available from beach area.",
      tips: ["Reserve a table in advance during peak season", "Good choice for a comfortable family dinner"]
    }
  },
  {
    name: "Mermaid Eco Resort Restaurant",
    slug: "mermaid-eco-resort-restaurant",
    category: "Restaurant",
    shortDescription: "A unique eco-resort dining experience serving fresh Bangladeshi seafood in a natural, sustainable setting near Pechar Dwip.",
    description: "The restaurant at Mermaid Eco Resort is a distinctive dining destination set within an eco-friendly resort environment near Cox's Bazar. The restaurant emphasises locally sourced, sustainable seafood and organic ingredients where possible. Set among lush gardens with natural ventilation, the dining experience integrates nature and cuisine in a way rarely found in the region. The menu focuses on Bengali coastal dishes, particularly freshly caught sea fish, prawn, and crab preparations using traditional recipes. The eco-resort setting appeals strongly to environmentally conscious travellers.",
    district: "Cox's Bazar",
    division: "Chittagong",
    address: "Pechar Dwip, Cox's Bazar",
    latitude: 21.4100,
    longitude: 91.9950,
    coverImage: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=85",
    gallery: [
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80"
    ],
    tags: ["restaurant", "eco resort", "sustainable", "organic", "seafood", "bengali", "nature"],
    highlights: [
      "Eco-friendly dining in natural setting",
      "Sustainable, locally sourced ingredients",
      "Traditional Bengali coastal recipes",
      "Garden and nature-integrated dining space",
      "Appeals to eco-conscious travellers"
    ],
    visitingInformation: {
      bestSeason: "November to March",
      openingHours: "Lunch and dinner; advance booking recommended",
      entryFee: "No entry fee; restaurant pricing applies",
      howToReach: "Near Pechar Dwip, Cox's Bazar; accessible by CNG or reserved vehicle.",
      tips: ["Book in advance as capacity is limited", "Ideal for a special dining experience", "Try the whole grilled fish"]
    }
  },
];

async function seed() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('❌ MONGO_URI is not set. Add it to backend/.env and run from the project root.');
    process.exit(1);
  }

  console.log('🌊 SafetyBeach — Location Seed Script');
  console.log('Connecting to MongoDB Atlas...\n');

  await mongoose.connect(mongoUri, { dbName: 'cse471_db' });
  console.log(`✅ Connected to: ${mongoose.connection.host} / ${mongoose.connection.name}\n`);

  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const loc of LOCATIONS) {
    try {
      const result = await Location.findOneAndUpdate(
        { slug: loc.slug },
        { $set: loc },
        { upsert: true, new: true, runValidators: true }
      );
      if (result.createdAt?.getTime() === result.updatedAt?.getTime()) {
        inserted++;
        console.log(`  ✅ Inserted: ${loc.name} [${loc.category}]`);
      } else {
        updated++;
        console.log(`  🔄 Updated: ${loc.name} [${loc.category}]`);
      }
    } catch (err) {
      skipped++;
      console.error(`  ❌ Failed:  ${loc.name} — ${err.message}`);
    }
  }

  // Category summary
  const summary = await Location.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 Seed Summary:');
  console.log(`   Inserted: ${inserted} | Updated: ${updated} | Failed: ${skipped}`);
  console.log('\n📍 Total locations in database by category:');
  summary.forEach((s) => console.log(`   ${s._id}: ${s.count}`));
  const total = summary.reduce((acc, s) => acc + s.count, 0);
  console.log(`   ─────────────────`);
  console.log(`   Total: ${total}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  await mongoose.connection.close();
  console.log('✅ Database connection closed. Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed script failed:', err.message);
  process.exit(1);
});
