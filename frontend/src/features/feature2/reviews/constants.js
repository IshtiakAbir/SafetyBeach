import { Waves, Hotel, UtensilsCrossed, Landmark, Sparkles } from 'lucide-react';

export const TARGET_CATEGORIES = [
  { value: 'Beach', label: 'Beaches', icon: Waves, color: '#06b6d4' },
  { value: 'Hotel', label: 'Hotels', icon: Hotel, color: '#6366f1' },
  { value: 'Restaurant', label: 'Restaurants', icon: UtensilsCrossed, color: '#ef4444' },
  { value: 'Tourist Attraction', label: 'Attractions', icon: Landmark, color: '#a855f7' },
  { value: 'Tourism Service', label: 'Tourism services', icon: Sparkles, color: '#f59e0b' }
];
export const categoryMeta = (v) => TARGET_CATEGORIES.find((c) => c.value === v) || { label: v, icon: Sparkles, color: '#94a3b8' };

export const ASPECTS = [
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'safety', label: 'Safety' },
  { key: 'value', label: 'Value for money' },
  { key: 'service', label: 'Service' }
];

export const TRAVELLER_TYPES = [
  { value: 'SOLO', label: 'Solo' },
  { value: 'COUPLE', label: 'Couple' },
  { value: 'FAMILY', label: 'Family' },
  { value: 'FRIENDS', label: 'Friends' },
  { value: 'BUSINESS', label: 'Business' }
];

export const SORTS = [
  { value: 'recent', label: 'Most recent' },
  { value: 'helpful', label: 'Most helpful' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' }
];
