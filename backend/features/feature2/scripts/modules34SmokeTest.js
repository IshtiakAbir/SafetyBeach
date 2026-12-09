/**
 * End-to-end smoke test for Module 3 (Beach Facility Status Tracker) and
 * Module 4 (Rating & Review System). No extra packages needed.
 *
 * Start the backend first (`npm run dev`), seed shared locations once
 * (`npm run seed:locations`), then from the /backend folder run:
 *
 *   node features/feature2/scripts/modules34SmokeTest.js
 *
 * Optional env: API_URL (default http://localhost:5001/api),
 *               ADMIN_EMAIL + ADMIN_PASSWORD to also test staff status updates.
 *
 * What it changes: registers throw-away accounts (m34.test.*@example.com), files
 * facility reports on one AVAILABLE facility (pushes it to OUT_OF_SERVICE, then
 * back to AVAILABLE), and creates reviews that it DELETES at the end.
 * Run it against your development database, not production.
 */

const API = process.env.API_URL || 'http://localhost:5001/api';
let passed = 0;
let failed = 0;
const createdReviews = [];

const check = (cond, label, extra = '') => {
  if (cond) { passed++; console.log(`  ✅ ${label}`); }
  else { failed++; console.log(`  ❌ ${label} ${extra}`); }
};

const call = async (method, path, { body, cookie } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const token = (res.headers.get('set-cookie') || '').match(/token=([^;]+)/)?.[1];
  let json = {};
  try { json = await res.json(); } catch { /* not JSON */ }
  return { status: res.status, json, cookie: token ? `token=${token}` : null };
};

const register = async (name) => {
  const email = `m34.test.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@example.com`;
  const r = await call('POST', '/auth/register', { body: { name, email, password: 'secret123', confirmPassword: 'secret123' } });
  return r.cookie;
};

async function module3(users) {
  const [A, B, C, D] = users;
  console.log('\nModule 3 — Beach Facility Availability & Status Tracker');

  const noAuth = await call('GET', '/feature2/facilities/beaches');
  check(noAuth.status === 401, 'requires login (401)');

  const beaches = await call('GET', '/feature2/facilities/beaches', { cookie: A });
  check(beaches.status === 200 && beaches.json.total > 0, `beaches with facilities (${beaches.json.total})`);
  const beach = beaches.json.data?.find((b) => b.beachSlug === 'laboni-beach') || beaches.json.data?.[0];
  if (!beach) { console.log('  ⚠️  No facilities — restart the backend so samples are seeded.'); return; }
  check(beach.byType && Object.keys(beach.byType).length === 5, `${beach.name}: per-type counts for 5 facility types`);
  if (!beach.beachId) console.log('  ℹ️  Facilities not linked to locations yet — run `npm run seed:locations` and restart.');

  const list = await call('GET', `/feature2/facilities?beach=${beach.beachSlug}`, { cookie: A });
  check(list.status === 200 && list.json.total === beach.counts.total, `list matches beach total (${list.json.total})`);
  check(list.json.data?.every((f) => typeof f.openNow === 'boolean' && 'minutesSinceUpdate' in f), 'computed openNow / last-updated fields');

  const toilets = await call('GET', `/feature2/facilities?beach=${beach.beachSlug}&type=TOILET`, { cookie: A });
  check(toilets.json.data?.length > 0 && toilets.json.data.every((f) => f.type === 'TOILET'), 'type filter (TOILET)');
  const usable = await call('GET', `/feature2/facilities?beach=${beach.beachSlug}&status=AVAILABLE,LIMITED`, { cookie: A });
  check(usable.json.data?.every((f) => ['AVAILABLE', 'LIMITED'].includes(f.status)), 'status filter (usable)');
  const badType = await call('GET', '/feature2/facilities?type=SPA', { cookie: A });
  check(badType.status === 400, 'invalid type rejected (400)');

  const [lng, lat] = list.json.data[0].location.coordinates;
  const near = await call('GET', `/feature2/facilities?lat=${lat}&lng=${lng}&radiusKm=1`, { cookie: A });
  const dist = near.json.data?.map((f) => f.distanceKm) || [];
  check(near.status === 200 && dist.length > 0 && dist.every((x, i) => i === 0 || dist[i - 1] <= x), 'near-me list sorted by distance');
  const nearest = await call('GET', `/feature2/facilities/nearest?lat=${lat}&lng=${lng}`, { cookie: A });
  check(nearest.status === 200 && nearest.json.data?.length === 5, 'nearest usable facility per type ($geoNear)');

  // Pick an AVAILABLE facility whose status wasn't set by staff in the last hour
  const target = list.json.data.find((f) => f.status === 'AVAILABLE' && !(f.lastStaffUpdateAt && Date.now() - new Date(f.lastStaffUpdateAt) < 3600e3));
  if (!target) { console.log('  ⚠️  No suitable AVAILABLE facility to test reports — skipping report checks.'); return; }
  console.log(`  ↳ testing reports on ${target.name} (${target.code})`);

  const noIssue = await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: A, body: { status: 'OUT_OF_SERVICE' } });
  check(noIssue.status === 400, 'out-of-service report needs an issue or note (400)');

  const r1 = await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: A, body: { status: 'OUT_OF_SERVICE', issues: ['NO_WATER'], note: 'Smoke test' } });
  check(r1.status === 201 && r1.json.data?.status === 'AVAILABLE' && r1.json.data?.pendingReport?.status === 'OUT_OF_SERVICE', '1st report → still AVAILABLE, shown as unconfirmed');

  const again = await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: A, body: { status: 'OUT_OF_SERVICE', issues: ['DIRTY'] } });
  check(again.status === 429, 'same traveller can’t report again within 10 min (429)');

  const r2 = await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: B, body: { status: 'OUT_OF_SERVICE', issues: ['LOCKED'] } });
  check(r2.json.data?.status === 'OUT_OF_SERVICE' && r2.json.data?.statusSource === 'TRAVELLERS', '2nd traveller agrees → OUT_OF_SERVICE (by travellers)');
  check(r2.json.data?.activeIssues?.includes('NO_WATER') && r2.json.data?.activeIssues?.includes('LOCKED'), 'issues from both reports combined');

  const detail = await call('GET', `/feature2/facilities/${target._id}`, { cookie: A });
  check(detail.json.recentReports?.length >= 2 && detail.json.myLastReport?.status === 'OUT_OF_SERVICE', 'detail shows recent reports + my last report');
  check(detail.json.data?.statusHistory?.[0]?.status === 'OUT_OF_SERVICE', 'status history recorded');

  // Restore
  await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: C, body: { status: 'AVAILABLE' } });
  const r4 = await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: D, body: { status: 'AVAILABLE' } });
  check(r4.json.data?.status === 'AVAILABLE' && r4.json.data?.activeIssues?.length === 0, '2 travellers say working → back to AVAILABLE, issues cleared');

  const mine = await call('GET', '/feature2/facilities/my-reports', { cookie: A });
  check(mine.json.total >= 1 && mine.json.data?.[0]?.facility?.code === target.code, '"my reports" lists the report');

  const forbidden = await call('PATCH', `/feature2/facilities/${target._id}/status`, { cookie: A, body: { status: 'CLOSED' } });
  check(forbidden.status === 403, 'traveller can’t set official status (403)');

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const al = await call('POST', '/auth/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
    const S = al.cookie;
    check(al.json.user?.role === 'admin', 'admin login');
    const s1 = await call('PATCH', `/feature2/facilities/${target._id}/status`, { cookie: S, body: { status: 'LIMITED', note: 'Smoke test — 1 cubicle closed' } });
    check(s1.json.data?.status === 'LIMITED' && s1.json.data?.statusSource === 'STAFF', 'staff sets LIMITED');
    const E = await register('M34 Tester E');
    const F = await register('M34 Tester F');
    await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: E, body: { status: 'OUT_OF_SERVICE', issues: ['BROKEN'] } });
    const locked = await call('POST', `/feature2/facilities/${target._id}/report`, { cookie: F, body: { status: 'OUT_OF_SERVICE', issues: ['BROKEN'] } });
    check(locked.json.data?.status === 'LIMITED' && locked.json.data?.pendingReport?.status === 'OUT_OF_SERVICE', 'staff status protected for 60 min (travellers → unconfirmed)');
    const att = await call('GET', '/feature2/facilities/admin/attention', { cookie: S });
    check(att.json.data?.some((f) => f._id === target._id), 'appears in "Needs attention"');
    const s2 = await call('PATCH', `/feature2/facilities/${target._id}/status`, { cookie: S, body: { status: 'AVAILABLE', note: '' } });
    check(s2.json.data?.status === 'AVAILABLE', 'staff restores AVAILABLE');
  } else {
    console.log('  ℹ️  Staff checks skipped (set ADMIN_EMAIL and ADMIN_PASSWORD to include them)');
  }
}

async function module4([A, B]) {
  console.log('\nModule 4 — Rating & Review System');
  const beaches = await call('GET', '/feature2/reviews/targets?category=Beach', { cookie: A });
  check(beaches.status === 200 && beaches.json.total > 0, `reviewable beaches (${beaches.json.total})`);
  const beach = beaches.json.data?.find((b) => /laboni/i.test(b.name)) || beaches.json.data?.[0];
  const services = await call('GET', '/feature2/reviews/targets?category=Tourism%20Service', { cookie: A });
  check(services.json.total > 0 && services.json.data.every((s) => s.targetType === 'Service'), `tourism services (${services.json.total})`);
  if (!beach) { console.log('  ⚠️  No beaches — run `npm run seed:locations` first.'); return; }

  const bad = await call('POST', '/feature2/reviews', { cookie: A, body: { targetType: 'Location', targetId: beach._id, rating: 6, comment: 'Lovely beach overall' } });
  check(bad.status === 400, 'rating 6 rejected (400)');
  const short = await call('POST', '/feature2/reviews', { cookie: A, body: { targetType: 'Location', targetId: beach._id, rating: 4, comment: 'ok' } });
  check(short.status === 400, 'too-short comment rejected (400)');

  const before = await call('GET', `/feature2/reviews/target/Location/${beach._id}`, { cookie: A });
  const c0 = before.json.summary?.count || 0;

  const ra = await call('POST', '/feature2/reviews', { cookie: A, body: { targetType: 'Location', targetId: beach._id, rating: 5, comment: 'Clean toilets and lifeguards on duty (automated test).', aspects: { cleanliness: 5, safety: 4 } } });
  check(ra.status === 201, 'A reviews the beach 5★');
  if (ra.json.data?._id) createdReviews.push({ id: ra.json.data._id, cookie: A });
  const dup = await call('POST', '/feature2/reviews', { cookie: A, body: { targetType: 'Location', targetId: beach._id, rating: 3, comment: 'Second try at reviewing' } });
  check(dup.status === 409, 'one review per traveller per place (409)');

  const rb = await call('POST', '/feature2/reviews', { cookie: B, body: { targetType: 'Location', targetId: beach._id, rating: 3, comment: 'Crowded in the evening (automated test).' } });
  check(rb.status === 201, 'B reviews the beach 3★');
  if (rb.json.data?._id) createdReviews.push({ id: rb.json.data._id, cookie: B });

  const view = await call('GET', `/feature2/reviews/target/Location/${beach._id}`, { cookie: B });
  check(view.json.summary?.count === c0 + 2 && view.json.myReview?._id === rb.json.data?._id, 'summary count +2 and myReview returned');
  if (c0 === 0) check(view.json.summary?.average === 4 && view.json.summary?.distribution?.['5'] === 1, 'average 4.0, distribution correct');

  const self = await call('POST', `/feature2/reviews/${ra.json.data?._id}/helpful`, { cookie: A });
  check(self.status === 400, "can't vote own review helpful");
  const vote = await call('POST', `/feature2/reviews/${ra.json.data?._id}/helpful`, { cookie: B });
  check(vote.json.markedHelpful === true && vote.json.helpfulCount === 1, 'B marks A helpful');
  const rep = await call('POST', `/feature2/reviews/${rb.json.data?._id}/report`, { cookie: A, body: { reason: 'Spam or advertising' } });
  check(rep.status === 200 && rep.json.hidden === false, 'report recorded (not hidden after 1)');

  const notMine = await call('PATCH', `/feature2/reviews/${ra.json.data?._id}`, { cookie: B, body: { rating: 1 } });
  check(notMine.status === 403, "B can't edit A's review (403)");
  const edit = await call('PATCH', `/feature2/reviews/${ra.json.data?._id}`, { cookie: A, body: { rating: 4 } });
  check(edit.status === 200 && edit.json.data?.edited, 'A edits to 4★');
  if (c0 === 0) check(edit.json.summary?.average === 3.5, 'average recalculated to 3.5');

  const svc = services.json.data?.[0];
  if (svc) {
    const rs = await call('POST', '/feature2/reviews', { cookie: A, body: { targetType: 'Service', targetId: svc._id, rating: 5, comment: 'Friendly and on time (automated test).' } });
    check(rs.status === 201 && rs.json.data?.targetCategory === 'Tourism Service', `tourism service review (${svc.name})`);
    if (rs.json.data?._id) createdReviews.push({ id: rs.json.data._id, cookie: A });
  }
  const top = await call('GET', '/feature2/reviews/top?category=Beach&limit=20', { cookie: A });
  check(top.json.data?.some((s) => s.target === beach._id), 'beach in top-rated list');
}

const run = async () => {
  console.log(`\n🏖️  SafetyBeach Modules 3 & 4 smoke test → ${API}`);
  const h = await call('GET', '/health');
  check(h.status === 200 && h.json.database?.connected, 'backend up and MongoDB connected');
  if (!h.json.database?.connected) return;
  const users = await Promise.all(['A', 'B', 'C', 'D'].map((n) => register(`M34 Tester ${n}`)));
  check(users.every(Boolean), 'registered 4 test travellers');
  await module3(users);
  await module4(users);
};

const cleanup = async () => {
  if (!createdReviews.length) return;
  console.log('\nCleanup');
  for (const { id, cookie } of createdReviews) {
    const r = await call('DELETE', `/feature2/reviews/${id}`, { cookie });
    check(r.status === 200, `deleted test review ${id}`);
  }
};

run()
  .catch((e) => { failed++; console.error('\n💥 Test crashed:', e.message, '\n   Is the backend running at', API, '?'); })
  .then(cleanup)
  .catch(() => {})
  .finally(() => {
    console.log(`\n${failed ? '❌' : '✅'} ${passed} passed, ${failed} failed\n`);
    process.exit(failed ? 1 : 0);
  });
