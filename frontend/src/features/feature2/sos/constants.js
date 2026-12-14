import { Waves, HeartPulse, Bandage, Compass, ShieldAlert, AlertTriangle } from 'lucide-react';

export const EMERGENCY_TYPES = [
  { value: 'DROWNING', label: 'Drowning / Rip current', icon: Waves },
  { value: 'MEDICAL', label: 'Medical emergency', icon: HeartPulse },
  { value: 'INJURY', label: 'Injury', icon: Bandage },
  { value: 'LOST', label: 'Lost / Missing person', icon: Compass },
  { value: 'THEFT_ASSAULT', label: 'Theft / Assault', icon: ShieldAlert },
  { value: 'OTHER', label: 'Other', icon: AlertTriangle }
];

export const emergencyLabel = (v) => EMERGENCY_TYPES.find((t) => t.value === v)?.label || v;

export const RESPONDER_LABELS = {
  LIFEGUARD: { label: 'Lifeguard', color: '#06b6d4' },
  TOURIST_POLICE: { label: 'Tourist Police', color: '#6366f1' },
  AMBULANCE: { label: 'Ambulance', color: '#ef4444' },
  COAST_GUARD: { label: 'Coast Guard', color: '#0ea5e9' },
  FIRE_SERVICE: { label: 'Fire Service', color: '#f97316' }
};

export const STATUS_STYLES = {
  PENDING: { label: 'Waiting for responder', color: '#f59e0b' },
  ACKNOWLEDGED: { label: 'Acknowledged', color: '#38bdf8' },
  EN_ROUTE: { label: 'Help is on the way', color: '#10b981' },
  RESOLVED: { label: 'Resolved', color: '#22c55e' },
  CANCELLED: { label: 'Cancelled', color: '#94a3b8' }
};

export const ACTIVE_STATUSES = ['PENDING', 'ACKNOWLEDGED', 'EN_ROUTE'];

/** Preset test locations — handy when testing on a laptop far from the coast. */
export const TEST_LOCATIONS = [
  { name: "Sugandha Point, Cox's Bazar", lat: 21.4258, lng: 91.978 },
  { name: "Laboni Point, Cox's Bazar", lat: 21.437, lng: 91.9765 },
  { name: 'Inani Beach', lat: 21.231, lng: 92.044 },
  { name: 'Kuakata Sea Beach', lat: 21.8158, lng: 90.1195 },
  { name: "Saint Martin's Island", lat: 20.6275, lng: 92.3225 }
];

/** National emergency number (Bangladesh). */
export const NATIONAL_EMERGENCY_NUMBER = '999';

export const mapsLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

export const timeAgo = (date) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(date).toLocaleDateString();
};

/** Distance in metres between two lat/lng points. */
export const distanceMeters = (a, b) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
