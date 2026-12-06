import F3BeachFacilityPoint from '../models/BeachFacilityPoint.js';

const DEFAULT_FACILITY_POINTS = [
  {
    pointCode: 'FAC-BUS-01',
    name: "Cox's Bazar Central Bus Terminal",
    category: 'Transport Hub',
    district: "Cox's Bazar",
    address: 'Link Road, Jhilonja, Cox\'s Bazar',
    latitude: 21.4335,
    longitude: 92.0278,
    facilitiesAvailable: ['Intercity Coaches', 'CNG Stand', 'Ticket Counters', 'Restrooms'],
    openHours: '24 Hours',
    notes: 'Main arrival terminal for Dhaka and Chattogram tourist coaches.'
  },
  {
    pointCode: 'FAC-AIR-01',
    name: "Cox's Bazar Domestic Airport",
    category: 'Transport Hub',
    district: "Cox's Bazar",
    address: 'Airport Road, Cox\'s Bazar Town',
    latitude: 21.4522,
    longitude: 91.9639,
    facilitiesAvailable: ['Domestic Terminal', 'Airport Taxi Stand', 'ATM', 'Luggage Desk'],
    openHours: '06:00 AM – 09:00 PM',
    notes: 'Closest air link to Laboni and Kolatoli beaches.'
  },
  {
    pointCode: 'FAC-GHAT-01',
    name: "Cox's Bazar Speedboat Ghat (6 No. Ghat)",
    category: 'Transport Hub',
    district: "Cox's Bazar",
    address: 'Bakkhali River Jetty, Cox\'s Bazar',
    latitude: 21.4596,
    longitude: 91.9765,
    facilitiesAvailable: ['Speedboat Dock', 'Ferry Terminal', 'Life Jacket Rental'],
    openHours: '06:30 AM – 05:30 PM',
    notes: 'Primary embarkation point for Maheshkhali Island and Sonadia Island.'
  },
  {
    pointCode: 'FAC-HOSP-01',
    name: "Cox's Bazar Sadar Hospital (250 Bed)",
    category: 'Hospital & Medical',
    district: "Cox's Bazar",
    address: 'Hospital Road, Cox\'s Bazar Town',
    latitude: 21.4422,
    longitude: 92.0098,
    facilitiesAvailable: ['24/7 Emergency Ward', 'Trauma Care', 'Ambulance Dispatch', 'Pharmacy'],
    openHours: '24 Hours',
    notes: 'Primary government emergency medical hospital serving coastal visitors.'
  },
  {
    pointCode: 'FAC-MED-02',
    name: 'Kolatoli Beachside Medical Clinic & Pharmacy',
    category: 'Hospital & Medical',
    district: "Cox's Bazar",
    address: 'Kolatoli Circle, Cox\'s Bazar',
    latitude: 21.4165,
    longitude: 92.0082,
    facilitiesAvailable: ['First Aid', '24-Hour Pharmacy', 'Dehydration & Sting Care'],
    openHours: '24 Hours',
    notes: 'Quick access clinic right beside the hotel zone.'
  },
  {
    pointCode: 'FAC-EMG-01',
    name: 'Laboni Beach Tourist Police & Lifeguard HQ',
    category: 'Emergency & Safety',
    district: "Cox's Bazar",
    address: 'Laboni Beach Entrance, Cox\'s Bazar',
    latitude: 21.4279,
    longitude: 92.0064,
    facilitiesAvailable: ['Tourist Police Desk', 'Lifeguard Tower', 'Lost & Found', 'First Aid'],
    openHours: '24 Hours',
    notes: 'Central coastal safety and tourist assistance station.'
  },
  {
    pointCode: 'FAC-EMG-02',
    name: 'Himchari Tourist Police & Rescue Outpost',
    category: 'Emergency & Safety',
    district: "Cox's Bazar",
    address: 'Marine Drive, Himchari',
    latitude: 21.3585,
    longitude: 91.9912,
    facilitiesAvailable: ['Police Patrol', 'Highway Assistance', 'Emergency Shelter'],
    openHours: '24 Hours',
    notes: 'Safety checkpoint midway between town beaches and Inani.'
  },
  {
    pointCode: 'FAC-ATM-01',
    name: 'Sugandha Point ATM, Lockers & Beach Market Hub',
    category: 'Facility & ATM',
    district: "Cox's Bazar",
    address: 'Sugandha Beach Road, Cox\'s Bazar',
    latitude: 21.4336,
    longitude: 92.0038,
    facilitiesAvailable: ['24/7 Multi-Bank ATMs', 'Shower & Changing Rooms', 'Beach Gear Rental'],
    openHours: '07:00 AM – 11:30 PM',
    notes: 'Convenient tourist facility cluster with cash booths and washrooms.'
  },
  {
    pointCode: 'FAC-ATM-02',
    name: 'Kolatoli Dolphin Mor Transit & ATM Plaza',
    category: 'Facility & ATM',
    district: "Cox's Bazar",
    address: 'Dolphin Mor, Kolatoli Road',
    latitude: 21.4197,
    longitude: 92.0095,
    facilitiesAvailable: ['ATMs', 'CNG & Tomtom Stand', 'Convenience Stores', 'Pharmacy'],
    openHours: '24 Hours',
    notes: 'Major landmark junction connecting Kolatoli Road to Marine Drive.'
  },
  {
    pointCode: 'FAC-FAC-03',
    name: 'Marine Drive Zero Point Rest & View Area',
    category: 'Facility & ATM',
    district: "Cox's Bazar",
    address: 'Kolatoli South End, Marine Drive',
    latitude: 21.4048,
    longitude: 92.0042,
    facilitiesAvailable: ['Parking Bay', 'Tea & Snack Stalls', 'Scenic Overlook'],
    openHours: '05:30 AM – 09:00 PM',
    notes: 'Official southern gateway to the 80 km Marine Drive highway.'
  },
  {
    pointCode: 'FAC-TRN-04',
    name: 'Inani Beach Chander Gari & CNG Stand',
    category: 'Transport Hub',
    district: "Cox's Bazar",
    address: 'Inani Beach Main Gate, Ukhia',
    latitude: 21.2688,
    longitude: 92.0124,
    facilitiesAvailable: ['Jeep (Chander Gari) Stand', 'CNG Parking', 'Restrooms'],
    openHours: '06:00 AM – 08:00 PM',
    notes: 'Return transport hub at Inani coral beach.'
  },
  {
    pointCode: 'FAC-BCH-01',
    name: "Saint Martin's Jetty Point (Teknaf Coastal Ferry)",
    category: 'Transport Hub',
    district: "Cox's Bazar",
    address: 'Damdamiya Ghat, Teknaf',
    latitude: 20.8975,
    longitude: 92.2889,
    facilitiesAvailable: ['Tourist Ship Terminal', 'Ticket Office', 'Coast Guard Checkpost'],
    openHours: '07:00 AM – 05:00 PM',
    notes: 'Departure pier for Saint Martin Island day cruises.'
  }
];

let seedPromise = null;

/**
 * Idempotently seeds coastal facility points for Feature 3 Travel Calculator.
 */
export const ensureTravelDataSeeded = async () => {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const count = await F3BeachFacilityPoint.countDocuments();
      if (count === 0) {
        await F3BeachFacilityPoint.insertMany(DEFAULT_FACILITY_POINTS);
        console.log('🧭 [Feature 3]: Seeded default coastal facility points into cse471_db.');
      }
    } catch (error) {
      console.error('⚠️ [Feature 3 Travel Seed Error]:', error.message);
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
};

export { DEFAULT_FACILITY_POINTS };
