/**
 * Shared configuration for Module 3 (Vehicle Booking) & Module 4 (Premium Membership).
 * All prices are in Bangladeshi Taka (BDT).
 */

export const CURRENCY = 'BDT';

/* ───────────────────────── Module 3 — Vehicle Types ───────────────────────── */

export const VEHICLE_TYPES = {
  cng: {
    id: 'cng',
    label: 'CNG Auto-Rickshaw',
    description: 'Affordable 3-seater for short hops between beach points in town.',
    seats: 3,
    baseFare: 40,
    perKm: 18,
    perMin: 1,
    minimumFare: 80,
    hourlyCapacity: 6,
    waterRoute: false,
    icon: 'Navigation'
  },
  motorbike: {
    id: 'motorbike',
    label: 'Motorbike Ride',
    description: 'Fastest solo option through Kolatoli and Marine Drive traffic.',
    seats: 1,
    baseFare: 30,
    perKm: 14,
    perMin: 0.8,
    minimumFare: 60,
    hourlyCapacity: 6,
    waterRoute: false,
    icon: 'Bike'
  },
  sedan: {
    id: 'sedan',
    label: 'Private Car (Sedan)',
    description: 'Air-conditioned car with driver for up to 4 travellers.',
    seats: 4,
    baseFare: 120,
    perKm: 32,
    perMin: 2,
    minimumFare: 250,
    hourlyCapacity: 4,
    waterRoute: false,
    icon: 'Car'
  },
  suv: {
    id: 'suv',
    label: 'SUV / Microbus',
    description: 'Spacious 7-seater for families and groups with luggage.',
    seats: 7,
    baseFare: 200,
    perKm: 42,
    perMin: 2.5,
    minimumFare: 400,
    hourlyCapacity: 3,
    waterRoute: false,
    icon: 'Truck'
  },
  chander_gari: {
    id: 'chander_gari',
    label: 'Chander Gari (Open Jeep)',
    description: "Classic Cox's Bazar open jeep — ideal for Marine Drive to Inani & Himchari.",
    seats: 10,
    baseFare: 150,
    perKm: 30,
    perMin: 2,
    minimumFare: 300,
    hourlyCapacity: 3,
    waterRoute: false,
    icon: 'Car'
  },
  tourist_bus: {
    id: 'tourist_bus',
    label: 'Tourist Coaster Bus',
    description: '25-seat coaster for large groups, school trips and corporate tours.',
    seats: 25,
    baseFare: 600,
    perKm: 70,
    perMin: 3,
    minimumFare: 1500,
    hourlyCapacity: 2,
    waterRoute: false,
    icon: 'Bus'
  },
  speedboat: {
    id: 'speedboat',
    label: 'Speedboat',
    description: 'Water transfer to Maheshkhali, Sonadia & island points (life jackets included).',
    seats: 10,
    baseFare: 300,
    perKm: 90,
    perMin: 0,
    minimumFare: 600,
    hourlyCapacity: 2,
    waterRoute: true,
    icon: 'Ship'
  }
};

/** Extra slots per vehicle type per hour that ONLY premium members can use (priority booking). */
export const PRIORITY_RESERVED_SLOTS = 2;

/** 22:00 – 05:59 rides get a night surcharge. */
export const NIGHT_SURCHARGE_PCT = 20;

export const BOOKING_RULES = {
  minLeadMinutes: 30, // pickup must be at least 30 minutes from now
  maxAdvanceDays: 60, // can book up to 60 days ahead
  standardAutoConfirmSeconds: 30, // standard bookings wait ~30s for a driver; premium get one instantly
  freeCancellationHoursStandard: 2, // standard: free cancellation until 2h before pickup
  lateCancellationFeePct: 20
};

/** Mock driver pool used to assign drivers to confirmed bookings. */
export const DRIVER_POOL = {
  cng: [
    { name: 'Abdul Karim', phone: '01711-203344', vehiclePlate: "Cox's Bazar-Tha 11-2045" },
    { name: 'Rafiqul Islam', phone: '01819-554120', vehiclePlate: "Cox's Bazar-Tha 11-3381" },
    { name: 'Nurul Amin', phone: '01556-778812', vehiclePlate: "Cox's Bazar-Tha 11-1907" }
  ],
  motorbike: [
    { name: 'Sajib Hossain', phone: '01675-401122', vehiclePlate: "Cox's Bazar-La 12-5510" },
    { name: 'Tanvir Ahmed', phone: '01918-662093', vehiclePlate: "Cox's Bazar-La 12-6874" }
  ],
  sedan: [
    { name: 'Mizanur Rahman', phone: '01712-998801', vehiclePlate: 'Chatta Metro-Ga 15-4421' },
    { name: 'Jashim Uddin', phone: '01815-330217', vehiclePlate: 'Chatta Metro-Ga 13-8090' }
  ],
  suv: [
    { name: 'Kamal Hossain', phone: '01713-445566', vehiclePlate: 'Chatta Metro-Cha 51-2214' },
    { name: 'Shahidul Alam', phone: '01820-117733', vehiclePlate: 'Chatta Metro-Cha 53-0098' }
  ],
  chander_gari: [
    { name: 'Badiul Alam', phone: '01716-882004', vehiclePlate: "Cox's Bazar-Gha 11-0712" },
    { name: 'Ismail Hossain', phone: '01830-559967', vehiclePlate: "Cox's Bazar-Gha 11-0935" }
  ],
  tourist_bus: [
    { name: 'Golam Mostafa', phone: '01711-660021', vehiclePlate: 'Chatta Metro-Ba 14-3307' }
  ],
  speedboat: [
    { name: 'Captain Harun Majhi', phone: '01818-404090', vehiclePlate: 'Boat Reg. CXB-SB-118' },
    { name: 'Captain Alamgir', phone: '01552-308811', vehiclePlate: 'Boat Reg. CXB-SB-204' }
  ]
};

/* ──────────────────────── Module 4 — Premium Plans ──────────────────────── */

export const PREMIUM_PLANS = {
  explorer: {
    id: 'explorer',
    name: 'Explorer',
    tierRank: 1,
    durationDays: 7,
    price: 5,
    billingLabel: 'per week',
    tagline: 'Try Premium for a short beach trip.',
    hotelDiscountPct: 10,
    restaurantDiscountPct: 10,
    vehicleDiscountPct: 5,
    color: '#38bdf8',
    perks: [
      'Personalized AI travel recommendations',
      '10% off partner hotels & restaurants',
      '5% off every vehicle booking',
      'Priority vehicle booking & instant driver assignment',
      'VIP airport pickup & beach photographer services'
    ]
  },
  voyager: {
    id: 'voyager',
    name: 'Voyager',
    tierRank: 2,
    durationDays: 30,
    price: 8,
    billingLabel: 'per month',
    tagline: 'Best value for a full holiday month.',
    hotelDiscountPct: 15,
    restaurantDiscountPct: 15,
    vehicleDiscountPct: 10,
    color: '#a78bfa',
    popular: true,
    perks: [
      'Everything in Explorer',
      '15% off partner hotels & restaurants',
      '10% off every vehicle booking',
      'Private local tour guide & personal lifeguard escort',
      'Free cancellation on vehicle bookings'
    ]
  },
  elite: {
    id: 'elite',
    name: 'Elite',
    tierRank: 3,
    durationDays: 90,
    price: 10,
    billingLabel: 'per 3 months',
    tagline: 'For frequent coastal travellers.',
    hotelDiscountPct: 20,
    restaurantDiscountPct: 20,
    vehicleDiscountPct: 15,
    color: '#fbbf24',
    perks: [
      'Everything in Voyager',
      '20% off partner hotels & restaurants',
      '15% off every vehicle booking',
      'Private speedboat island charter'
    ]
  },
  platinum: {
    id: 'platinum',
    name: 'Platinum',
    tierRank: 4,
    durationDays: 365,
    price: 199,
    billingLabel: 'per year',
    tagline: 'The complete premium coastal experience, all year.',
    hotelDiscountPct: 25,
    restaurantDiscountPct: 25,
    vehicleDiscountPct: 20,
    color: '#e5e7eb',
    perks: [
      'Everything in Elite',
      '25% off partner hotels & restaurants',
      '20% off every vehicle booking',
      '24/7 dedicated travel concierge',
      'All premium services unlocked for a full year'
    ]
  }
};

export const PREMIUM_SERVICES = [
  {
    id: 'airport_transfer',
    name: 'VIP Airport Pickup',
    description: "Meet-and-greet at Cox's Bazar Airport with a private AC car to your hotel.",
    minPlan: 'explorer',
    icon: 'Plane'
  },
  {
    id: 'beach_photographer',
    name: 'Beach Photography Session',
    description: '1-hour sunset photo session at Laboni, Sugandha or Inani with edited photos.',
    minPlan: 'explorer',
    icon: 'Camera'
  },
  {
    id: 'private_guide',
    name: 'Private Local Tour Guide',
    description: 'English/Bangla speaking certified guide for a full day (8 hours).',
    minPlan: 'voyager',
    icon: 'Map'
  },
  {
    id: 'lifeguard_escort',
    name: 'Personal Lifeguard Escort',
    description: 'A certified lifeguard accompanies your group during swimming time.',
    minPlan: 'voyager',
    icon: 'LifeBuoy'
  },
  {
    id: 'island_charter',
    name: 'Private Speedboat Island Charter',
    description: 'Private speedboat to Maheshkhali or Sonadia Island with a return trip.',
    minPlan: 'elite',
    icon: 'Ship'
  },
  {
    id: 'concierge',
    name: '24/7 Travel Concierge',
    description: 'Dedicated concierge for reservations, special requests and itinerary changes.',
    minPlan: 'platinum',
    icon: 'Headphones'
  }
];

export const RECOMMENDATION_INTERESTS = [
  'beaches',
  'food',
  'adventure',
  'relaxation',
  'culture',
  'family',
  'photography'
];

export const getPlan = (planId) => PREMIUM_PLANS[planId] || null;

export const planAllowsService = (planId, serviceId) => {
  const plan = getPlan(planId);
  const service = PREMIUM_SERVICES.find((s) => s.id === serviceId);
  if (!plan || !service) return false;
  return plan.tierRank >= PREMIUM_PLANS[service.minPlan].tierRank;
};
