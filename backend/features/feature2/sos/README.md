# 🆘 Emergency SOS & Location Sharing — Feature 2 (Member 2)

Travellers can send an emergency SOS with their **real-time GPS location** to the
nearest **lifeguards, tourist police and emergency services**. While the SOS is
active the browser keeps sharing the traveller's live location, and responders
manage the request from a **Responder Console**.

---

## 1. What was added

```
backend/features/feature2/
├── index.js                         ← mounts /sos routes + auto-seeds responders
└── sos/
    ├── models/SOSRequest.js         ← f2_sos_requests collection (GeoJSON + 2dsphere)
    ├── models/EmergencyResponder.js ← f2_emergency_responders collection (GeoJSON + 2dsphere)
    ├── controllers/sosController.js ← all SOS + console logic
    ├── routes/sosRoutes.js          ← /api/feature2/sos/*
    ├── services/responderService.js ← $geoNear nearest-responder search, dispatch matrix, seeding
    ├── services/sosNotifier.js      ← email alerts (Gmail, same creds as weather alerts)
    ├── services/placeService.js     ← "near Sugandha Point" lookup from shared locations
    ├── services/geoUtils.js         ← haversine, lat/lng validation
    ├── data/sampleResponders.js     ← 15 sample posts (Cox's Bazar, Kuakata, Saint Martin)
    └── scripts/
        ├── sosSmokeTest.js          ← end-to-end API test (no extra packages)
        ├── makeAdmin.js             ← promote a user to admin (responder console)
        └── seedResponders.js        ← re-seed sample responders

frontend/src/features/feature2/
├── index.jsx                        ← tabs: Weather & Alerts | Emergency SOS | Responder Console
├── WeatherPage.jsx / SubscribeForm.jsx  ← fixed /api/api URL bug when VITE_API_URL ends in /api
└── sos/
    ├── SOSPage.jsx                  ← traveller SOS page
    ├── ResponderConsole.jsx         ← admin/responder dashboard
    ├── useLiveLocation.js           ← navigator.geolocation.watchPosition hook
    ├── sosApi.js                    ← API calls via shared api client
    ├── constants.js
    └── components/ (SOSButton, LocationMap, NearbyResponders, ActiveSOSPanel)
```

No shared files (`server.js`, `App.jsx`, `authMiddleware.js`, `User.js`) were changed.

## 2. How it works

1. Traveller opens **Dashboard → Beach Explorer → Emergency SOS** (`/dashboard/feature2?tab=sos`).
2. The browser asks for location permission; position updates live (`watchPosition`).
3. Nearest responders within 25 km are listed (MongoDB `$geoNear`), with tap-to-call.
4. Traveller picks the emergency type and **holds the SOS button for 2 seconds** (prevents accidental taps).
5. Backend saves the SOS, picks the 2 nearest responders of each relevant type
   (e.g. DROWNING → Lifeguard, Coast Guard, Ambulance, Tourist Police), emails them
   (if Gmail is configured) and returns immediately.
6. While active, the page re-sends location every time the traveller moves >15 m
   (max once per 10 s) plus a 30 s heartbeat, and polls for status changes every 10 s.
7. Responders (users with `role: "admin"`) see it in the **Responder Console**, which
   auto-refreshes every 8 s and beeps on new SOS. They move it
   PENDING → ACKNOWLEDGED → EN_ROUTE → RESOLVED and can assign a responder.
8. Traveller can tap **"I'm safe — cancel SOS"** at any time.

Only **one active SOS per traveller** is allowed (a second one returns 409 with the existing SOS).

## 3. Database (MongoDB — `cse471_db`)

| Collection | Purpose | Key fields |
|---|---|---|
| `f2_sos_requests` | one doc per SOS | `user`, `emergencyType`, `location` (GeoJSON Point, 2dsphere), `locationHistory[]` (last 200 points), `status`, `notifiedResponders[]`, `assignedResponder`, `timeline[]` |
| `f2_emergency_responders` | lifeguard posts, police, ambulance, coast guard, fire | `name`, `type`, `phone`, `email`, `location` (GeoJSON Point, 2dsphere), `available` |

GeoJSON stores coordinates as **[longitude, latitude]**. Indexes are created automatically by Mongoose.
Sample responders are auto-inserted the first time the server starts **if the responders collection is empty**.
They are marked `isSample: true`; lifeguard phone numbers are placeholders and government
services use 999 — replace them with verified contacts (add an `email` to a responder to have
it receive SOS emails).

## 4. API (`/api/feature2/sos`, all require login)

| Method | Endpoint | Who | Description |
|---|---|---|---|
| POST | `/` | traveller | Send SOS. Body: `{ lat, lng, accuracy?, emergencyType?, message?, contactPhone?, peopleCount? }` |
| GET | `/active` | traveller | My active SOS or `null` |
| GET | `/my` | traveller | My last 20 SOS |
| GET | `/:id` | owner/admin | Full SOS incl. location history |
| PATCH | `/:id/location` | owner | Live location `{ lat, lng, accuracy? }` |
| PATCH | `/:id/cancel` | owner | Cancel `{ reason? }` |
| GET | `/responders/nearby?lat=&lng=&radiusKm=25&type=LIFEGUARD,AMBULANCE` | any | Nearest responders |
| GET | `/admin/requests?status=active\|all\|PENDING\|…` | admin | Console list + counts |
| PATCH | `/:id/status` | admin | `{ status, note?, responderId? }` |
| GET/POST | `/admin/responders` | admin | List / add responder `{ name, type, phone, email?, area?, lat, lng }` |
| PATCH | `/admin/responders/:rid` | admin | Update e.g. `{ available: false }` |

`emergencyType`: `DROWNING, MEDICAL, INJURY, LOST, THEFT_ASSAULT, OTHER`

## 5. Environment variables (backend/.env)

Nothing new is required. Optional:

```env
GMAIL_USER=yourgmail@gmail.com          # already used by weather alerts
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx  # Gmail App Password
SOS_CONTROL_EMAIL=you@example.com       # control-room inbox that gets EVERY SOS (comma-separated OK)
```

Without Gmail the SOS still works — the alert text is printed in the backend terminal instead.

---

## 6. Testing

### 6.1 Start the app
```bash
git checkout feature/member-2
npm run setup        # first time only
npm run dev          # backend :5001, frontend :5173
```
Check http://localhost:5001/api/feature2/status — it should list the `sos` endpoints. The backend
terminal shows `🆘 [Feature2 SOS]: Seeded 15 sample emergency responders.` the first time.

### 6.2 Automated API smoke test (≈25 checks)
In a second terminal:
```bash
cd backend
node features/feature2/sos/scripts/sosSmokeTest.js
```
To also test the responder console flow, first make an admin (see 6.4), then:
```bash
# macOS/Linux
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=yourpass node features/feature2/sos/scripts/sosSmokeTest.js
# Windows PowerShell
$env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="yourpass"; node features/feature2/sos/scripts/sosSmokeTest.js
```
Expected last line: `✅ N passed, 0 failed`.

### 6.3 Manual test in the browser (traveller)
1. Log in → Dashboard → **Beach Explorer** → **Emergency SOS** tab.
2. Allow location. You're probably not on a beach, so either:
   - click **Set location manually → Pick a beach… → Sugandha Point**, or
   - Chrome DevTools (F12) → ⋮ → More tools → **Sensors** → Location → *Other…* → `21.4258`, `91.978`.
     (This also lets you test **live movement**: change the coordinates while an SOS is active
     and watch "Last shared" update and the map move.)
3. "Nearest help" should list Sugandha lifeguard, tourist police, ambulance, with distances.
4. Choose **Drowning**, add a message, **hold SOS for 2 s** → green notice + "SOS active" panel.
5. Refresh the page → the active SOS is still shown (state is in MongoDB).
6. Click **I'm safe — cancel SOS → Yes** → it moves to history as CANCELLED.

### 6.4 Manual test (responder console)
1. Register a second account (e.g. `responder@test.com`).
2. Make it admin:
   ```bash
   cd backend
   node --env-file=.env features/feature2/sos/scripts/makeAdmin.js responder@test.com
   ```
   (or in MongoDB Atlas → `users` → edit the doc → `role: "admin"`).
3. Log out/in as that user → a **Responder Console** tab appears.
4. In another browser (or incognito) log in as the traveller and send an SOS.
5. Within ~8 s it appears in the console (with a beep). Pick a responder, add a note,
   click **Mark acknowledged → en route → resolved**. The traveller's page updates within ~10 s.

### 6.5 Check the data in MongoDB Atlas
Atlas → Browse Collections → `cse471_db` → `f2_sos_requests` and `f2_emergency_responders`.
Under **Indexes** you should see `location_2dsphere` on both.

### 6.6 Test on your phone (real GPS)
Geolocation only works on **https** or **localhost**, so use the deployed Render site
(https://safetybeach.onrender.com) after deployment, or a tunnel like `ngrok http 5173`.

---

## 7. Commit & push to `feature/member-2`

```bash
git checkout feature/member-2
git pull origin feature/member-2           # get latest first
git status                                 # make sure NO .env file is listed
git add backend/features/feature2 frontend/src/features/feature2
git commit -m "feat(feature2): emergency SOS with live location sharing and responder console"
git push origin feature/member-2
```
Then on GitHub open a Pull Request `main ← feature/member-2` and paste the
"How it works" and "Testing" sections above into the description.
