/**
 * SAMPLE beach facilities used to seed `f2_beach_facilities`.
 *
 * ⚠️ Demo data for development/testing. Positions are approximate offsets
 * from the beach coordinates in the shared seedLocations.js, and the starting
 * statuses are invented so every status can be seen in the UI.
 * Replace with surveyed facilities before real-world use.
 */

// Beach centres — same values as backend/scripts/seedLocations.js
const BEACHES = {
  'laboni-beach': { name: 'Laboni Beach', code: 'LAB', lat: 21.4272, lng: 92.0058 },
  'sugandha-beach': { name: 'Sugandha Beach', code: 'SUG', lat: 21.4350, lng: 92.0020 },
  'kolatoli-beach': { name: 'Kolatoli Beach', code: 'KOL', lat: 21.4180, lng: 92.0050 },
  'inani-beach': { name: 'Inani Beach', code: 'INA', lat: 21.2672, lng: 92.0106 },
  'patuartek-beach': { name: 'Patuartek Beach', code: 'PAT', lat: 21.2200, lng: 92.0050 }
};

// [suffix, type, name, landmark, dLat, dLng, extra]
const FULL = [
  ['WC-01', 'TOILET', 'Public Toilet — Main Entrance', 'Next to the main beach entrance gate', 0.0004, 0.0006, { gender: 'SEPARATE', fee: 5, capacity: 8, wheelchairAccessible: true }],
  ['WC-02', 'TOILET', 'Public Toilet — North Side', 'Behind the food stalls, north end', 0.0022, 0.0004, { gender: 'SEPARATE', fee: 5, capacity: 6 }],
  ['CR-01', 'CHANGING_ROOM', 'Changing Rooms', 'Beside lifeguard tower 1', 0.0008, 0.0002, { gender: 'SEPARATE', fee: 10, capacity: 10 }],
  ['SH-01', 'SHOWER', 'Freshwater Showers', 'Between the changing rooms and the sand', 0.0010, 0.0001, { gender: 'UNISEX', fee: 20, capacity: 6 }],
  ['DW-01', 'DRINKING_WATER', 'Drinking Water Point — Entrance', 'At the information kiosk', 0.0003, 0.0008, { is24Hours: true }],
  ['DW-02', 'DRINKING_WATER', 'Drinking Water Point — South', 'Near the beach chairs, south end', -0.0018, 0.0003, { is24Hours: true }],
  ['FA-01', 'FIRST_AID', 'First-Aid Post', 'At the lifeguard / tourist police booth', 0.0006, -0.0002, { opensAt: '07:00', closesAt: '19:00', managedBy: 'Lifeguard service', wheelchairAccessible: true }]
];
const SMALL = [FULL[0], FULL[2], FULL[4], FULL[6]];

// Starting statuses so the demo shows a mix: [beachSlug, suffix] → status/issues/note
const DEMO_STATUS = {
  'laboni-beach:WC-02': { status: 'OUT_OF_SERVICE', activeIssues: ['NO_WATER'], statusNote: 'Water pump under repair' },
  'laboni-beach:SH-01': { status: 'LIMITED', activeIssues: ['LONG_QUEUE'], statusNote: '2 of 6 showers working' },
  'sugandha-beach:DW-02': { status: 'OUT_OF_SERVICE', activeIssues: ['BROKEN'], statusNote: 'Tap broken' },
  'sugandha-beach:CR-01': { status: 'LIMITED', activeIssues: ['DIRTY'] },
  'kolatoli-beach:FA-01': { status: 'LIMITED', activeIssues: ['UNSTAFFED'], statusNote: 'Staff on patrol — call 999 in an emergency' },
  'inani-beach:WC-01': { status: 'UNKNOWN' },
  'patuartek-beach:DW-01': { status: 'OUT_OF_SERVICE', activeIssues: ['NO_WATER'] }
};

const round = (n) => Math.round(n * 1e6) / 1e6;

const SAMPLE_FACILITIES = Object.entries(BEACHES).flatMap(([slug, b]) => {
  const list = slug === 'inani-beach' || slug === 'patuartek-beach' ? SMALL : FULL;
  return list.map(([suffix, type, name, landmark, dLat, dLng, extra]) => {
    const demo = DEMO_STATUS[`${slug}:${suffix}`] || { status: 'AVAILABLE' };
    return {
      code: `${b.code}-${suffix}`,
      name,
      type,
      beachSlug: slug,
      beachName: b.name,
      landmark,
      coordinates: [round(b.lng + dLng), round(b.lat + dLat)],
      opensAt: '06:00',
      closesAt: '20:00',
      managedBy: "Cox's Bazar Beach Management (sample)",
      ...extra,
      ...demo,
      statusSource: 'STAFF'
    };
  });
});

export default SAMPLE_FACILITIES;
