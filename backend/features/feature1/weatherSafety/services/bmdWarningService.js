import { XMLParser, XMLValidator } from 'fast-xml-parser';

const FEED_URL =
    'https://cap.bmd.gov.bd/api/cap/rss.xml';

const OFFICIAL_URL =
    'https://cap.bmd.gov.bd/bmd-cap-alerts';

const CACHE_TTL = 5 * 60 * 1000;

let cache = null;
let pending = null;

const parser = new XMLParser({
    removeNSPrefix: true,
    ignoreAttributes: false,
    parseTagValue: false,
    processEntities: false
});

const array = value =>
    value == null ? [] :
    Array.isArray(value) ? value : [value];

const text = value =>
    typeof value === 'string' ? value.trim() : '';

async function fetchXML(url) {
    const parsed = new URL(url);

    if (
        parsed.origin !== 'https://cap.bmd.gov.bd' ||
        !parsed.pathname.startsWith('/api/cap/')
    ) {
        throw new Error('Untrusted BMD URL');
    }

    const response = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        redirect: 'error'
    });

    if (!response.ok) {
        throw new Error(`BMD HTTP ${response.status}`);
    }

    const xml = await response.text();

    if (
        xml.length > 5000000 ||
        /<!DOCTYPE|<!ENTITY/i.test(xml) ||
        XMLValidator.validate(xml) !== true
    ) {
        throw new Error('Invalid BMD XML');
    }

    return parser.parse(xml);
}

export function normalizeAlert(document, url, now = Date.now()) {
    const alert = document?.alert;

    if (!alert) {
        throw new Error('Invalid CAP document');
    }

    const identifier = text(alert.identifier);
    const sender = text(alert.sender);
    const sent = Date.parse(alert.sent);

    if (
        !identifier ||
        !sender.endsWith('@bmd.gov.bd') ||
        !Number.isFinite(sent)
    ) {
        throw new Error('Invalid CAP metadata');
    }

    if (
        alert.status !== 'Actual' ||
        alert.scope !== 'Public'
    ) return [];

    return array(alert.info).map(info => {
        const effective = Date.parse(
            info.effective || alert.sent
        );

        const expires = Date.parse(info.expires);

        let status = 'TIME_UNVERIFIED';

        if (
            Number.isFinite(effective) &&
            Number.isFinite(expires) &&
            expires > effective
        ) {
            status = expires <= now
                ? 'EXPIRED'
                : effective > now
                    ? 'UPCOMING'
                    : 'WITHIN_VALIDITY_PERIOD';
        }

        return {
            identifier,
            sender,
            sent: alert.sent,
            messageType: text(alert.msgType),
            references: text(alert.references),
            language: text(info.language),
            event: text(info.event),
            headline: text(info.headline),
            severity: text(info.severity),
            urgency: text(info.urgency),
            certainty: text(info.certainty),
            effective: info.effective || alert.sent,
            expires: info.expires || null,
            description: text(info.description),
            instruction: text(info.instruction),

            areas: array(info.area).map(area => ({
                description: text(area.areaDesc),
                polygons: array(area.polygon),
                circles: array(area.circle)
            })),

            status,
            source: 'Bangladesh Meteorological Department',
            sourceUrl: url
        };
    });
}

async function loadWarnings() {
    const feed = await fetchXML(FEED_URL);

    if (!feed?.rss?.channel) {
        throw new Error('Invalid BMD RSS structure');
    }

    const items = array(feed.rss.channel.item);

    const results = await Promise.allSettled(
        items.map(async item => {
            const url = text(item.link);
            const document = await fetchXML(url);

            return normalizeAlert(document, url);
        })
    );

    const alerts = results
        .filter(result => result.status === 'fulfilled')
        .flatMap(result => result.value);

    const failed = results.filter(
        result => result.status === 'rejected'
    ).length;

    const result = {
        available: failed === 0,
        status: failed > 0
            ? 'PARTIAL_FEED'
            : 'FEED_RETRIEVED',

        source: 'Bangladesh Meteorological Department',
        sourceUrl: OFFICIAL_URL,
        checkedAt: new Date().toISOString(),

        totalFeedItems: items.length,
        failedItems: failed,

        currentBulletins: alerts.filter(alert =>
            alert.status === 'WITHIN_VALIDITY_PERIOD' &&
            ['Alert', 'Update'].includes(alert.messageType)
        ),

        upcomingBulletins: alerts.filter(alert =>
            alert.status === 'UPCOMING'
        ),

        expiredBulletins: alerts.filter(alert =>
            alert.status === 'EXPIRED'
        ).length,

        unverifiedBulletins: alerts.filter(alert =>
            alert.status === 'TIME_UNVERIFIED'
        ).length,

        notice: 'Feed coverage and local beach restrictions are not independently verified.'
    };

    if (failed === 0) {
        cache = result;
    }

    return result;
}

export async function getBMDWarnings() {
    if (
        cache &&
        Date.now() - Date.parse(cache.checkedAt) < CACHE_TTL
    ) {
        return {
            ...cache,
            cached: true,
            currentBulletins: cache.currentBulletins.filter(
                alert => Date.parse(alert.expires) > Date.now()
            )
        };
    }

    if (pending) return pending;

    pending = loadWarnings().catch(error => {
        console.warn('[BMD Warning]', error.message);

        return {
            available: false,
            status: 'UNAVAILABLE',
            source: 'Bangladesh Meteorological Department',
            sourceUrl: OFFICIAL_URL,
            checkedAt: new Date().toISOString(),
            currentBulletins: [],
            notice: 'Official warning feed could not be verified.'
        };
    });

    try {
        return await pending;
    } finally {
        pending = null;
    }
}