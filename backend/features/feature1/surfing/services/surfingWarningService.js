import {
    getBMDWarnings
} from '../../weatherSafety/services/bmdWarningService.js';

const REGIONAL_AREAS = [
    'bay of bengal',
    'north bay',
    'central bay',
    'coastal areas',
    'coastal districts',
    'bangladesh',
    'bengal coast'
];

function normalize(value) {
    return String(value ?? '')
        .toLowerCase()
        .replace(/['\u2019]/g, '')
        .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function containsArea(value, area) {
    const target = normalize(area);

    return target.length > 0 &&
        (` ${normalize(value)} `)
            .includes(` ${target} `);
}

function getLocationTerms(beach) {
    const terms = [
        beach.name,
        beach.district
    ];

    const district = normalize(beach.district);

    if (district.includes('coxs bazar')) {
        terms.push(
            'coxs bazar',
            'chattogram',
            'chittagong'
        );
    }

    if (district.includes('patuakhali')) {
        terms.push(
            'patuakhali',
            'barishal',
            'barisal',
            'payra'
        );
    }

    return [...new Set(
        terms.map(normalize).filter(Boolean)
    )];
}

export function matchSurfingWarnings(
    beach,
    warningData,
    now = Date.now()
) {
    const localTerms = getLocationTerms(beach);

    const matched = new Map();
    const regional = new Map();
    const unresolved = new Map();

    for (const alert of [
        ...(warningData?.currentBulletins || []),
        ...(warningData?.upcomingBulletins || [])
    ]) {

        const effective = Date.parse(alert.effective);
        const expires = Date.parse(alert.expires);

        if (
            !alert.identifier ||
            !Number.isFinite(effective) ||
            !Number.isFinite(expires) ||
            expires <= now ||
            !['Alert', 'Update'].includes(
                alert.messageType
            )
        ) continue;

        const areas = (alert.areas || [])
            .map(area => area.description);

        const localMatch = areas.some(area =>
            localTerms.some(term =>
                containsArea(area, term)
            )
        );

        const regionalMatch = areas.some(area =>
            REGIONAL_AREAS.some(term =>
                containsArea(area, term)
            )
        );

        const result = {
            ...alert,
            matchedLocation: beach.name,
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

        if (
            !target.has(alert.identifier) ||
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
        location: beach.name,
        source: warningData?.source,
        sourceUrl: warningData?.sourceUrl,
        checkedAt: warningData?.checkedAt,

        feedStatus:
            warningData?.status || 'UNAVAILABLE',

        matchedWarnings: [...matched.values()],
        regionalWarnings: [...regional.values()],
        unresolvedWarnings: [...unresolved.values()],

        coverageVerified: false
    };
}

export async function getSurfingWarnings(beach) {
    try {
        const warnings = await getBMDWarnings();

        return matchSurfingWarnings(
            beach,
            warnings
        );

    } catch (error) {
        console.warn(
            '[SurfingWarnings]',
            error.message
        );

        return matchSurfingWarnings(beach, {
            status: 'UNAVAILABLE',
            currentBulletins: []
        });
    }
}
