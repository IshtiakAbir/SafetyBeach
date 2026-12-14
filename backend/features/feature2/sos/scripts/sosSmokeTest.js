/**
 * End-to-end smoke test for the Emergency SOS API (no extra packages needed).
 * Start the backend first (`npm run dev`), then from the backend folder run:
 *
 *   node features/feature2/sos/scripts/sosSmokeTest.js
 *
 * Optional environment variables:
 *   API_URL         default http://localhost:5001/api
 *   ADMIN_EMAIL     \ if both are set, the responder/admin flow is tested too
 *   ADMIN_PASSWORD  /  (make the user admin first with makeAdmin.js)
 *
 * It registers a throw-away traveller account (sos.test.<timestamp>@example.com)
 * and leaves its test SOS documents in the database marked CANCELLED/RESOLVED.
 */

const API = process.env.API_URL || 'http://localhost:5001/api';
let passed = 0;
let failed = 0;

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
  const setCookie = res.headers.get('set-cookie') || '';
  const token = setCookie.match(/token=([^;]+)/)?.[1];
  let json = {};
  try { json = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, json, cookie: token ? `token=${token}` : null };
};

// Sugandha Point, Cox's Bazar (in the water just off the beach)
const BEACH = { lat: 21.4258, lng: 91.9780 };

const run = async () => {
  console.log(`\n🆘 SafetyBeach SOS smoke test → ${API}\n`);

  console.log('1. Health');
  const h = await call('GET', '/health');
  check(h.status === 200 && h.json.database?.connected, 'backend up and MongoDB connected', JSON.stringify(h.json));
  if (!h.json.database?.connected) return;

  console.log('2. Auth');
  const email = `sos.test.${Date.now()}@example.com`;
  const reg = await call('POST', '/auth/register', {
    body: { name: 'SOS Tester', email, password: 'secret123', confirmPassword: 'secret123' }
  });
  check(reg.status === 201 && reg.cookie, 'register traveller + receive JWT cookie', JSON.stringify(reg.json));
  const cookie = reg.cookie;

  const unauth = await call('POST', '/feature2/sos', { body: BEACH });
  check(unauth.status === 401, 'SOS without login is rejected (401)');

  console.log('3. Nearby responders');
  const near = await call('GET', `/feature2/sos/responders/nearby?lat=${BEACH.lat}&lng=${BEACH.lng}&radiusKm=10`, { cookie });
  check(near.status === 200 && near.json.total > 0, `found ${near.json.total} responders within 10 km`);
  const d = near.json.data?.map((r) => r.distanceKm) || [];
  check(d.every((x, i) => i === 0 || d[i - 1] <= x), 'results sorted nearest-first');
  if (near.json.data?.[0]) console.log(`     nearest: ${near.json.data[0].name} (${near.json.data[0].distanceKm} km)`);

  console.log('4. Validation');
  const badLoc = await call('POST', '/feature2/sos', { cookie, body: { lat: 'abc', lng: 200 } });
  check(badLoc.status === 400, 'invalid coordinates rejected (400)');

  console.log('5. Send SOS');
  const sos = await call('POST', '/feature2/sos', {
    cookie,
    body: { ...BEACH, accuracy: 12, emergencyType: 'DROWNING', message: 'Friend pulled out by rip current', contactPhone: '+8801700000000', peopleCount: 2 }
  });
  check(sos.status === 201, 'SOS created (201)', JSON.stringify(sos.json));
  const id = sos.json.data?._id;
  check(sos.json.data?.status === 'PENDING', 'status is PENDING');
  check(sos.json.data?.notifiedResponders?.length > 0, `${sos.json.data?.notifiedResponders?.length} responders notified`);
  check(sos.json.data?.notifiedResponders?.[0]?.type === 'LIFEGUARD', 'DROWNING alerts a LIFEGUARD first');
  check(!!sos.json.data?.nearestPlace?.name, `nearest place: ${sos.json.data?.nearestPlace?.name}`);

  const dup = await call('POST', '/feature2/sos', { cookie, body: BEACH });
  check(dup.status === 409 && dup.json.data?._id === id, 'second SOS while one is active → 409 with existing SOS');

  console.log('6. Live location sharing');
  const moved = await call('PATCH', `/feature2/sos/${id}/location`, { cookie, body: { lat: 21.4265, lng: 91.9785, accuracy: 8 } });
  check(moved.status === 200 && moved.json.data?.location?.coordinates?.[1] === 21.4265, 'location updated');
  const active = await call('GET', '/feature2/sos/active', { cookie });
  check(active.json.data?._id === id, 'GET /active returns the SOS');
  const full = await call('GET', `/feature2/sos/${id}`, { cookie });
  check(full.json.data?.locationHistory?.length === 2, 'location history has 2 points');

  // Admin flow (optional)
  let adminCookie = null;
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    console.log('7. Responder console (admin)');
    const al = await call('POST', '/auth/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
    adminCookie = al.cookie;
    check(al.status === 200 && al.json.user?.role === 'admin', 'admin login', `role=${al.json.user?.role}`);
    const forbidden = await call('GET', '/feature2/sos/admin/requests', { cookie });
    check(forbidden.status === 403, 'traveller blocked from console (403)');
    const list = await call('GET', '/feature2/sos/admin/requests?status=active', { cookie: adminCookie });
    check(list.status === 200 && list.json.data?.some((s) => s._id === id), 'admin sees the active SOS');
    const ack = await call('PATCH', `/feature2/sos/${id}/status`, { cookie: adminCookie, body: { status: 'ACKNOWLEDGED', note: 'Lifeguard notified' } });
    check(ack.json.data?.status === 'ACKNOWLEDGED', 'PENDING → ACKNOWLEDGED');
    const enr = await call('PATCH', `/feature2/sos/${id}/status`, { cookie: adminCookie, body: { status: 'EN_ROUTE', responderId: sos.json.data.notifiedResponders[0].responder } });
    check(enr.json.data?.status === 'EN_ROUTE' && enr.json.data?.assignedResponder?.name, `EN_ROUTE, assigned ${enr.json.data?.assignedResponder?.name}`);
    const back = await call('PATCH', `/feature2/sos/${id}/status`, { cookie: adminCookie, body: { status: 'PENDING' } });
    check(back.status === 400, 'invalid backwards transition rejected (400)');
    const res = await call('PATCH', `/feature2/sos/${id}/status`, { cookie: adminCookie, body: { status: 'RESOLVED', note: 'Rescued, first aid given' } });
    check(res.json.data?.status === 'RESOLVED', 'EN_ROUTE → RESOLVED');
    const late = await call('PATCH', `/feature2/sos/${id}/location`, { cookie, body: BEACH });
    check(late.status === 404, 'no location updates after resolved');
  } else {
    console.log('7. Responder console — skipped (set ADMIN_EMAIL and ADMIN_PASSWORD to include it)');
  }

  console.log('8. Cancel');
  if (!adminCookie) {
    const cancel = await call('PATCH', `/feature2/sos/${id}/cancel`, { cookie, body: { reason: 'Smoke test — false alarm' } });
    check(cancel.status === 200 && cancel.json.data?.status === 'CANCELLED', 'traveller cancels SOS');
  }
  const again = await call('PATCH', `/feature2/sos/${id}/cancel`, { cookie });
  check(again.status === 400, 'cannot cancel a closed SOS (400)');
  const none = await call('GET', '/feature2/sos/active', { cookie });
  check(none.json.data === null, 'no active SOS any more');
  const hist = await call('GET', '/feature2/sos/my', { cookie });
  check(hist.json.total === 1, 'history shows 1 SOS');
  const tl = hist.json.data?.[0]?.timeline?.map((t) => t.status).join(' → ');
  console.log(`     timeline: ${tl}`);
};

run()
  .catch((e) => { failed++; console.error('\n💥 Test crashed:', e.message, '\n   Is the backend running at', API, '?'); })
  .finally(() => {
    console.log(`\n${failed ? '❌' : '✅'} ${passed} passed, ${failed} failed\n`);
    process.exit(failed ? 1 : 0);
  });
