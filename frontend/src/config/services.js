/**
 * SafetyBeach - Centralized Service Configuration
 * Edit this file to update service names, descriptions, images, and routes.
 * Team members: do NOT change the route or id values.
 */

export const SERVICES = [
  {
    id: 'feature1-surfing',
    title: 'Surfing & Marine Forecasts',
    description: 'Explore coastal forecasts, marine conditions and official weather advisories.',
    route: '/dashboard/feature1/surfing',
    icon: 'Waves',
    image: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1400&q=85',
    accentColor: '#0891b2',
    gradientFrom: 'rgba(8,145,178,0.85)',
    gradientTo: 'rgba(14,165,233,0.6)',
    tagline: 'Understand coastal and marine conditions.',
    cta: 'View Marine Forecasts',
    highlights: [
      'Dynamic beach selection',
      'Weather and marine forecast data',
      'Official BMD advisories',
      'Database-backed forecast caching'
    ]
  },
  {
    id: 'feature1-navigation',
    title: 'Map & Navigation',
    description: 'Explore destinations, find road routes, estimate journey times and discover nearby facilities.',
    route: '/dashboard/feature1/navigation',
    icon: 'Map',
    image: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1400&q=85',
    accentColor: '#0369a1',
    gradientFrom: 'rgba(3, 105, 161, 0.85)',
    gradientTo: 'rgba(6, 182, 212, 0.6)',
    tagline: 'Explore destinations and plan your journey.',
    cta: 'Find Directions',
    highlights: [
      'Interactive OpenStreetMap',
      'Dynamic location search',
      'Road routes and journey estimates',
      'Nearby facility information'
    ]
  },
  {
    id: 'feature1-weather-safety',
    title: 'Weather & Marine Safety',
    description: 'Explore current weather, wave conditions, ocean currents and activity recommendations before visiting the beach.',
    route: '/dashboard/feature1/weather-safety',
    icon: 'CloudSun',
    image: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1400&q=85',
    accentColor: '#0284c7',
    gradientFrom: 'rgba(2, 132, 199, 0.85)',
    gradientTo: 'rgba(6, 182, 212, 0.6)',
    tagline: 'Explore coastal weather and marine conditions.',
    cta: 'Check Conditions',
    highlights: [
      'Current weather conditions',
      'Marine and wave forecasts',
      'Ocean current information',
      'Activity safety recommendations'
    ]
  },

  {
    id: 'feature1',
    title: 'Discover & Save Places',
    description:
      'Explore beaches, hotels, restaurants, and tourist attractions around Cox\'s Bazar. Save your favourites for quick access anytime.',
    icon: 'Heart',
    route: '/dashboard/feature1',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1400&q=85',
    cta: 'Explore Places',
    accentColor: '#0284c7',
    gradientFrom: 'rgba(2, 132, 199, 0.85)',
    gradientTo: 'rgba(6, 182, 212, 0.6)',
    tagline: 'Find beaches, hotels, restaurants & attractions.',
    highlights: [
      'Browse 20+ real Cox\'s Bazar locations',
      'Save favourites for quick access',
      'Filter by category & search',
      'Detailed info, gallery & visitor tips',
    ],
  },
  {
    id: 'feature2',
    title: 'Beach Explorer',
    description:
      'Discover hidden gems, popular coastlines, and top-rated beaches near you or at your travel destination. Find your perfect shore.',
    icon: 'Compass',
    route: '/dashboard/feature2',
    image: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1400&q=85',
    cta: 'Explore Beaches',
    accentColor: '#06b6d4',
    gradientFrom: 'rgba(6, 182, 212, 0.85)',
    gradientTo: 'rgba(14, 165, 233, 0.6)',
    tagline: 'Your next favourite beach awaits.',
    highlights: [
      'Interactive beach map',
      'User ratings & reviews',
      'Amenities & facilities',
      'Pet-friendly & accessible beaches',
    ],
  },
  {
    id: 'feature3',
    title: 'Beach Safety Guide',
    description:
      'Access essential beach emergency instructions, rip-current swimming precautions, pre-visit tourist safety tips, and 24/7 rescue hotlines.',
    icon: 'LifeBuoy',
    route: '/dashboard/feature3',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1400&q=85',
    cta: 'Open Safety Guide',
    accentColor: '#10b981',
    gradientFrom: 'rgba(16, 185, 129, 0.85)',
    gradientTo: 'rgba(5, 150, 105, 0.6)',
    tagline: 'Enjoy the Beach, Stay Safe.',
    highlights: [
      'Emergency response instructions',
      'Rip-current & swimming precautions',
      'Interactive pre-visit safety checklist',
      '24/7 lifeguard & tourist police contacts',
    ],
  },
  {
    id: 'feature4',
    title: 'Travel Assistance',
    description:
      'Get 24/7 travel support, local guides, emergency contacts, and coastal destination recommendations whenever you need them.',
    icon: 'LifeBuoy',
    route: '/dashboard/feature4',
    image: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1400&q=85',
    cta: 'Get Assistance',
    accentColor: '#f59e0b',
    gradientFrom: 'rgba(245, 158, 11, 0.85)',
    gradientTo: 'rgba(217, 119, 6, 0.6)',
    tagline: 'Help is always a tap away.',
    highlights: [
      'Emergency contact directory',
      'Local travel guides',
      'Translation & currency tools',
      'SOS & rescue information',
    ],
  },
];

