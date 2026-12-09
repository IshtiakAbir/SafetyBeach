import { Toilet, Shirt, ShowerHead, GlassWater, BriefcaseMedical, CircleCheck, TriangleAlert, CircleX, CircleHelp } from 'lucide-react';

export const FACILITY_TYPES = {
  TOILET: { label: 'Toilets', single: 'Toilet', icon: Toilet, color: '#38bdf8' },
  CHANGING_ROOM: { label: 'Changing rooms', single: 'Changing room', icon: Shirt, color: '#a78bfa' },
  SHOWER: { label: 'Showers', single: 'Shower', icon: ShowerHead, color: '#22d3ee' },
  DRINKING_WATER: { label: 'Drinking water', single: 'Drinking water', icon: GlassWater, color: '#60a5fa' },
  FIRST_AID: { label: 'First aid', single: 'First aid', icon: BriefcaseMedical, color: '#f87171' }
};
export const TYPE_ORDER = Object.keys(FACILITY_TYPES);

export const STATUS = {
  AVAILABLE: { label: 'Available', short: 'Working', icon: CircleCheck, color: '#22c55e', bg: 'rgba(34,197,94,0.14)' },
  LIMITED: { label: 'Limited', short: 'Limited', icon: TriangleAlert, color: '#f59e0b', bg: 'rgba(245,158,11,0.14)' },
  OUT_OF_SERVICE: { label: 'Out of service', short: 'Out of service', icon: CircleX, color: '#ef4444', bg: 'rgba(239,68,68,0.14)' },
  UNKNOWN: { label: 'Status unknown', short: 'Unknown', icon: CircleHelp, color: '#94a3b8', bg: 'rgba(148,163,184,0.14)' }
};

export const ISSUES = {
  NO_WATER: 'No water',
  DIRTY: 'Dirty',
  LOCKED: 'Locked',
  BROKEN: 'Broken',
  LONG_QUEUE: 'Long queue',
  NO_SUPPLIES: 'No soap / supplies',
  UNSTAFFED: 'No staff present',
  OTHER: 'Other'
};

export const GENDER_LABELS = { MALE: 'Men', FEMALE: 'Women', SEPARATE: 'Men & women (separate)', UNISEX: 'Unisex', FAMILY: 'Family' };

export const SOURCE_LABELS = { STAFF: 'beach staff', TRAVELLERS: 'travellers', SYSTEM: 'system' };

export const ago = (min) => {
  if (min == null) return 'never';
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.round(min / 60)} h ago`;
  return `${Math.round(min / 1440)} d ago`;
};

export const hoursText = (f) => (f.is24Hours ? 'Open 24 hours' : `${f.opensAt}–${f.closesAt}`);
export const mapsLink = (f) => `https://www.google.com/maps?q=${f.location.coordinates[1]},${f.location.coordinates[0]}`;
