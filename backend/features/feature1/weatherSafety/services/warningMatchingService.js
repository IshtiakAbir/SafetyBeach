const BEACH_AREAS = {
    "Cox's Bazar": [
        'coxs bazar',
        'chattogram',
        'chittagong'
    ],
    "Kuakata": [
        'kuakata',
        'patuakhali',
        'barishal',
        'barisal',
        'payra'
    ],
    "Saint Martin": [
        'saint martin',
        'st martin',
        'teknaf',
        'coxs bazar',
        'chattogram',
        'chittagong'
    ]
};

const REGIONAL_AREAS = [
    'bay of bengal',
    'north bay',
    'central bay',
    'coastal areas',
    'coastal districts',
    'bangladesh'
];

function normalize(value) {
    return String(value ?? '')
        .toLowerCase()
        .replace(/['\u2019]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function containsArea(value, area) {
    return (` ${normalize(value)} `)
        .includes(` ${normalize(area)} `);
}

export function matchWarnings(
    location,
    warningData,
    now = Date.now()
) {
    if (!Object.hasOwn(BEACH_AREAS, location)) {
        throw new Error('Unsupported beach');
    }

    const matched = new Map();
    const regional = new Map();
    const unresolved = new Map();

    const bulletins = warningData?.currentBulletins || [];

    for (const alert of bulletins) {
        const effective = Date.parse(alert.effective);
        const expires = Date.parse(alert.expires);

        if (
            !alert.identifier ||
            !Number.isFinite(effective) ||
            !Number.isFinite(expires) ||
            effective > now ||
            expires <= now ||
            !['Alert', 'Update'].includes(alert.messageType)
        ) continue;

        const areas = (alert.areas || [])
            .map(area => area.description);

        const localMatch = areas.some(area =>
            BEACH_AREAS[location].some(name =>
                containsArea(area, name)
            )
        );

        const regionalMatch = areas.some(area =>
            REGIONAL_AREAS.some(name =>
                containsArea(area, name)
            )
        );

        const result = {
            ...alert,
            matchedLocation: location,
            matchType: localMatch
                ? 'AREA_NAME_MATCH'
                : regionalMatch
                    ? 'REGIONAL_ADVISORY'
                    : 'LOCATION_UNCONFIRMED'
        };

        const target = localMatch
            ? matched
            : regionalMatch
                ? regional
                : unresolved;

        const previous = target.get(alert.identifier);

        if (
            !previous ||
            normalize(alert.language).startsWith('en')
        ) {
            target.set(alert.identifier, result);
        }
    }

    for (const id of matched.keys()) {
        regional.delete(id);
        unresolved.delete(id);
    }

    for (const id of regional.keys()) {
        unresolved.delete(id);
    }

    return {
        location,
        source: warningData?.source,
        sourceUrl: warningData?.sourceUrl,
        checkedAt: warningData?.checkedAt,
        feedStatus: warningData?.status || 'UNAVAILABLE',

        matchedWarnings: [...matched.values()],
        regionalWarnings: [...regional.values()],
        unresolvedWarnings: [...unresolved.values()],

        coverageVerified: false
    };
}