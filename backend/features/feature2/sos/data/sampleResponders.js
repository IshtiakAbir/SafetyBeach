/**
 * SAMPLE emergency responder posts used to seed `f2_emergency_responders`.
 *
 * ⚠️ These are DEMO entries for development/testing. Coordinates are
 * approximate. Government services use Bangladesh's national emergency
 * number 999. Lifeguard numbers are placeholders — replace them with
 * verified contacts before any real-world use.
 *
 * Coordinates are [longitude, latitude] (GeoJSON order).
 */
const SAMPLE_RESPONDERS = [
  // ── Cox's Bazar ──────────────────────────────────────────────
  { name: 'Laboni Point Lifeguard Post', type: 'LIFEGUARD', phone: '+8801000000001', area: "Laboni Point, Cox's Bazar", coordinates: [91.9768, 21.4372] },
  { name: 'Sugandha Point Lifeguard Post', type: 'LIFEGUARD', phone: '+8801000000002', area: "Sugandha Point, Cox's Bazar", coordinates: [91.9796, 21.4262] },
  { name: 'Kolatoli Point Lifeguard Post', type: 'LIFEGUARD', phone: '+8801000000003', area: "Kolatoli, Cox's Bazar", coordinates: [91.9829, 21.4121] },
  { name: 'Inani Beach Lifeguard Post', type: 'LIFEGUARD', phone: '+8801000000004', area: "Inani, Cox's Bazar", coordinates: [92.0446, 21.2300] },
  { name: "Tourist Police — Cox's Bazar Zone", type: 'TOURIST_POLICE', phone: '999', area: "Kolatoli Road, Cox's Bazar", coordinates: [91.9858, 21.4235] },
  { name: 'Tourist Police Booth — Laboni', type: 'TOURIST_POLICE', phone: '999', area: "Laboni Point, Cox's Bazar", coordinates: [91.9785, 21.4380] },
  { name: "Cox's Bazar District Sadar Hospital (Ambulance)", type: 'AMBULANCE', phone: '999', area: "Cox's Bazar Town", coordinates: [91.9810, 21.4447] },
  { name: "Cox's Bazar Fire Service & Civil Defence", type: 'FIRE_SERVICE', phone: '999', area: "Cox's Bazar Town", coordinates: [91.9874, 21.4401] },
  { name: "Coast Guard — Cox's Bazar Station", type: 'COAST_GUARD', phone: '999', area: "Cox's Bazar", coordinates: [91.9720, 21.4480] },

  // ── Kuakata ──────────────────────────────────────────────────
  { name: 'Kuakata Beach Lifeguard Post', type: 'LIFEGUARD', phone: '+8801000000005', area: 'Kuakata Sea Beach', coordinates: [90.1200, 21.8160] },
  { name: 'Tourist Police — Kuakata', type: 'TOURIST_POLICE', phone: '999', area: 'Kuakata', coordinates: [90.1225, 21.8190] },
  { name: 'Kuakata Health Complex (Ambulance)', type: 'AMBULANCE', phone: '999', area: 'Kuakata', coordinates: [90.1260, 21.8230] },

  // ── Saint Martin's Island ────────────────────────────────────
  { name: "Saint Martin's Lifeguard Post", type: 'LIFEGUARD', phone: '+8801000000006', area: "Saint Martin's Island", coordinates: [92.3230, 20.6280] },
  { name: "Tourist Police — Saint Martin's", type: 'TOURIST_POLICE', phone: '999', area: "Saint Martin's Island", coordinates: [92.3245, 20.6300] },
  { name: "Coast Guard — Saint Martin's", type: 'COAST_GUARD', phone: '999', area: "Saint Martin's Island", coordinates: [92.3260, 20.6270] }
];

export default SAMPLE_RESPONDERS;
