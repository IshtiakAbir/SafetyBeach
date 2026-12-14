import F3SafetyGuide from '../models/SafetyGuide.js';
import F3EmergencyContact from '../models/EmergencyContact.js';

const DEFAULT_SAFETY_GUIDES = [
  {
    guideNumber: 1,
    category: 'emergency',
    title: 'What To Do in an Emergency?',
    subtitle: 'Critical response actions for beach emergencies',
    severity: 'critical',
    isCore: true,
    tips: [
      '1. Stay Calm — Avoid panic and assess the situation from a safe place',
      '2. Call for Help — Alert a lifeguard or local emergency service immediately',
      '3. Do Not Enter Dangerous Water — Do not attempt an in-water rescue unless trained and properly equipped',
      '4. Use a Floating Aid — When safe, throw a life ring or another floating object to someone in trouble'
    ],
    detailedGuidance:
      'In any coastal emergency, your first priority is preventing a second victim. Keep your eyes on the person in distress while pointing toward them so arriving lifeguards can spot them immediately. Use rescue tubes, life rings, or any buoyant object from shore rather than entering strong surf untrained.'
  },
  {
    guideNumber: 2,
    category: 'swimming_precautions',
    title: 'Safety instructions',
    subtitle: 'Swimming techniques and rip current escaping precautions',
    severity: 'warning',
    isCore: true,
    tips: [
      '1. Stay calm and try to float',
      '2. Never swim directly against the current',
      '3. Swim parallel to the shoreline to escape the current',
      '4. Once free, swim diagonally back towards the beach',
      '5. Wave your hands and shout for help if needed'
    ],
    detailedGuidance:
      'Rip currents are narrow, fast-moving channels of water pulling away from the shore—not undertow. They do not pull swimmers underwater; they carry you seaward. Conserve energy by floating or treading water, swim parallel to the beach until you exit the narrow current channel, and signal lifeguards by raising one arm.'
  },
  {
    guideNumber: 3,
    category: 'before_visiting',
    title: 'Before You Visit the Beach',
    subtitle: 'Essential tourist safety tips and pre-visit preparation checklist',
    severity: 'info',
    isCore: true,
    tips: [
      '1. Check weather and sea conditions',
      '2. Carry drinking water',
      '3. Apply sunscreen',
      '4. Keep a first-aid kit',
      '5. Save emergency contact numbers',
      '6. Keep children under supervision',
      '7. Follow local beach instructions'
    ],
    detailedGuidance:
      'Preparation before stepping onto the sand prevents most heat, hydration, and surf incidents. Verify flag colors at lifeguard towers upon arrival (Green: calm, Yellow: moderate surf/currents, Red: high hazard—stay out of deep water), hydrate frequently, and designate a clear shore meeting point for families.'
  },
  {
    guideNumber: 4,
    category: 'marine_wildlife',
    title: 'Jellyfish & Coral Safety Precautions',
    subtitle: 'Essential guidance for seasonal marine life awareness',
    severity: 'warning',
    isCore: true,
    tips: [
      'Avoid swimming in areas with jellyfish warning flags.',
      'Do not touch washed-up marine organisms on the shoreline.',
      'Rinse affected sting area with vinegar and seek lifeguard aid immediately.'
    ],
    detailedGuidance:
      'Seasonal currents can bring jellyfish closer to popular swimming zones. Never rub a sting with sand or fresh water, as this can trigger remaining stingers. Rinse gently with vinegar or seawater, remove visible tentacles using a card edge or tweezers, and consult the nearest lifeguard station.'
  }
];

const DEFAULT_EMERGENCY_CONTACTS = [
  {
    contactNumberId: 1,
    service_name: 'Tourist Police Control Room',
    contact_number: '+880 1769-690740',
    location_covered: "Cox's Bazar Beach Zone",
    category: 'police',
    is_24_7: true,
    notes: 'Immediate tourist security, lost-person reporting, and beach patrol coordination.'
  },
  {
    contactNumberId: 2,
    service_name: 'Sea Lifeguard & Rescue Station',
    contact_number: '+880 1819-812345',
    location_covered: 'Laboni & Sugandha Point',
    category: 'lifeguard',
    is_24_7: true,
    notes: 'Rapid water rescue, rip current alerts, and beachfront first aid response.'
  },
  {
    contactNumberId: 3,
    service_name: 'Sadar Hospital Emergency Ward',
    contact_number: '+880 341-62111',
    location_covered: "Central Cox's Bazar",
    category: 'hospital',
    is_24_7: true,
    notes: '24/7 trauma care, near-drowning medical stabilization, and ambulance dispatch.'
  },
  {
    contactNumberId: 4,
    service_name: 'Bangladesh Coast Guard Emergency',
    contact_number: '16111',
    location_covered: 'Coastal & Offshore Waters',
    category: 'coast_guard',
    is_24_7: true,
    notes: 'National maritime emergency helpline for offshore distress and marine incidents.'
  }
];

let seedPromise = null;

/**
 * Idempotently seeds initial safety guides and emergency contacts into MongoDB
 * ONLY if those collections are currently empty. Never modifies or drops existing records.
 */
export const ensureSafetyDataSeeded = async () => {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    try {
      const [guideCount, contactCount] = await Promise.all([
        F3SafetyGuide.countDocuments(),
        F3EmergencyContact.countDocuments()
      ]);

      if (guideCount === 0) {
        await F3SafetyGuide.insertMany(DEFAULT_SAFETY_GUIDES);
        console.log('🛟 [Feature 3]: Seeded default beach safety guides into cse471_db.');
      }

      if (contactCount === 0) {
        await F3EmergencyContact.insertMany(DEFAULT_EMERGENCY_CONTACTS);
        console.log('📞 [Feature 3]: Seeded default emergency contacts into cse471_db.');
      }
    } catch (error) {
      console.error('⚠️ [Feature 3 Seed Error]:', error.message);
      throw error;
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
};

export { DEFAULT_SAFETY_GUIDES, DEFAULT_EMERGENCY_CONTACTS };
