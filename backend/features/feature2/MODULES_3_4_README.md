# 🏖️ Feature 2 — Modules 3 & 4 (Member 2)

- **Module 3 — Beach Facility Availability & Status Tracker:** travellers check whether public
  toilets, changing rooms, showers, drinking-water points and first-aid posts are **available,
  limited or out of service**, see if they're open now, find the nearest working one, and report
  what they see. Beach staff (admin) set the official status.
- **Module 4 — Rating & Review System:** travellers rate (1–5★ + cleanliness, safety, value,
  service) and review beaches, hotels, restaurants, tourist attractions and other tourism
  services; mark reviews helpful, report bad ones; admins moderate.

UI (photo-based): beaches, hotels, restaurants and attractions use the cover photos from the shared
`locations` collection; tourism services reuse beach photos (`coverImage` on `f2_tourism_services`,
back-filled automatically on start). Places without a photo show a coloured icon instead.

UI: **Dashboard → Beach Explorer** → tabs **Beach Facilities** (`/dashboard/feature2?tab=facilities`)
and **Ratings & Reviews** (`/dashboard/feature2?tab=reviews`). The Facilities tab shows the beach's
Module 4 rating with a **Rate this beach** button.

---

## 1. Files

```
backend/features/feature2/
├── index.js                                ← mounts /facilities and /reviews, starts seeds
├── facilities/                             ← MODULE 3
│   ├── models/BeachFacility.js             ← f2_beach_facilities (GeoJSON 2dsphere)
│   ├── models/FacilityReport.js            ← f2_facility_reports (TTL 30 days)
│   ├── services/statusService.js           ← status rules, opening hours (Dhaka time)
│   ├── services/facilitySeed.js            ← sample seed + link to shared beaches
│   ├── data/sampleFacilities.js            ← 29 sample facilities on 5 beaches
│   ├── controllers/facilityController.js
│   └── routes/facilityRoutes.js            ← /api/feature2/facilities/*
├── reviews/                                ← MODULE 4
│   ├── models/Review.js                    ← f2_reviews (unique user + target)
│   ├── models/RatingSummary.js             ← f2_rating_summaries (cached aggregates)
│   ├── models/TourismService.js            ← f2_tourism_services ("other tourism services")
│   ├── data/sampleServices.js, services/serviceSeed.js
│   ├── services/ratingService.js           ← aggregation pipeline + Bayesian ranking
│   ├── controllers/reviewController.js
│   └── routes/reviewRoutes.js              ← /api/feature2/reviews/*
└── scripts/modules34SmokeTest.js           ← end-to-end API test for both modules

frontend/src/features/feature2/
├── index.jsx                               ← adds "Beach Facilities" + "Ratings & Reviews" tabs
├── shared/  StarRating.jsx, PlaceImage.jsx (photo + fallback), ui.js
├── facilities/ FacilitiesPage.jsx, facilityApi.js, constants.js,
│               components/ FacilityCard, FacilityModal, StatusBadge
└── reviews/    ReviewsPage.jsx, reviewsApi.js, constants.js,
                components/ PlaceTile (photo card), TargetReviews, RatingSummaryPanel, ReviewForm, ReviewItem
```

No shared files were changed. Beaches, hotels, restaurants and attractions are **read** from the
shared `locations` collection. Module 3 uses its own `f2_beach_facilities` collection and is
separate from Member 3's `f3_facility_points` (travel-distance points).

## 2. Database (MongoDB — `cse471_db`)

| Collection | Purpose | Key fields / indexes |
|---|---|---|
| `f2_beach_facilities` | One doc per toilet / changing room / shower / water point / first-aid post | `type`, `beach` → locations, `location` (GeoJSON, **2dsphere**), `opensAt`/`closesAt`/`is24Hours`, `fee`, `gender`, `wheelchairAccessible`, `status`, `statusSource`, `activeIssues`, `pendingReport`, `statusHistory[]` (last 50); index `{beach, type, status}` |
| `f2_facility_reports` | Traveller status reports | `facility`, `user`, `status`, `issues[]`, `note`, `applied`; **TTL** index removes reports after 30 days |
| `f2_reviews` | One review per traveller per place/service | `targetType` (Location/Service), `target`, `rating`, `aspects`, `comment`, `helpfulBy`, `reports`, `status`; **unique** `{user, targetType, target}` |
| `f2_rating_summaries` | Cached rating per place | `count`, `average`, `weighted`, `distribution{1..5}`, `aspects` |
| `f2_tourism_services` | Boat services, surf schools, tours, guides… | `name`, `serviceType`, `area`, `priceRange` |

Statuses: `AVAILABLE`, `LIMITED`, `OUT_OF_SERVICE`, `UNKNOWN`.
Issues: `NO_WATER, DIRTY, LOCKED, BROKEN, LONG_QUEUE, NO_SUPPLIES, UNSTAFFED, OTHER`.

### How a facility's status is decided (statusService.js)
1. **Staff** (admin) set the status directly — it applies immediately.
2. **Travellers** report *Working / Limited / Out of service*. The status changes only when
   **2 different travellers'** latest reports agree (within 6 h, counting only reports made since
   the status last changed). One report is shown as an *unconfirmed* warning.
3. For **60 minutes after a staff update**, traveller reports can't override it.
4. A report that matches the current status re-confirms it ("updated just now").
5. Each traveller can report the same facility once every **10 minutes**.
6. "Open now" is calculated from opening hours in **Bangladesh time (UTC+6)**, including overnight
   hours. Statuses older than 12 h are flagged "may be outdated".

### How ratings are calculated (ratingService.js)
After every review change an aggregation pipeline (`$match` → `$group` with `$avg`/`$sum`/`$cond`)
recomputes the place's summary. Rankings use a Bayesian average `(3.5×3 + Σratings)/(3 + count)`.
Reviews reported by 3 travellers are hidden until an admin restores them.

Sample facilities (29) and tourism services (10) are inserted on first start if their collections
are empty. They are marked `isSample: true`; positions are approximate and the starting statuses
are made up so every state appears in the demo.

## 3. API (all require login)

**Module 3 — `/api/feature2/facilities`**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/beaches` | Beaches with availability counts per type (+ Module 4 rating) |
| GET | `/?beach=laboni-beach&type=TOILET,SHOWER&status=AVAILABLE,LIMITED&openNow=true&accessible=true&free=true` | Facility list |
| GET | `/?lat=..&lng=..&radiusKm=3` | Near me (sorted by distance) |
| GET | `/nearest?lat=..&lng=..&type=TOILET` | Nearest usable & open facility per type (`$geoNear`) |
| GET | `/:id` | Detail + 10 recent reports + status history + my last report |
| POST | `/:id/report` | `{ status:'AVAILABLE'\|'LIMITED'\|'OUT_OF_SERVICE', issues?, note? }` |
| GET | `/my-reports` | My reports |
| PATCH | `/:id/status` | **admin** `{ status, note?, issues? }` official status |
| GET | `/admin/attention` | **admin** facilities that are down/limited/unknown or have unconfirmed reports |
| POST / PATCH | `/`, `/:id` | **admin** add / edit facility (`{ isActive:false }` removes) |

**Module 4 — `/api/feature2/reviews`**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/targets?category=Hotel&q=&sort=top\|most\|name` | Everything reviewable, with ratings |
| GET | `/top?category=Beach&limit=5` | Top rated |
| GET | `/target/:targetType/:targetId?sort=recent\|helpful\|highest\|lowest&rating=5&page=1` | Summary + reviews + my review |
| GET | `/my` | My reviews |
| POST | `/` | `{ targetType:'Location'\|'Service', targetId, rating, comment, title?, aspects?, visitDate?, travellerType? }` |
| PATCH / DELETE | `/:id` | Edit own / delete own (admin: any) |
| POST | `/:id/helpful`, `/:id/report` | Toggle helpful / report `{ reason }` |
| GET | `/services` · POST `/services` (admin) | List / add tourism services |
| GET | `/admin/reported` · PATCH `/:id/moderate` | **admin** moderation |

Review categories: `Beach, Hotel, Restaurant, Tourist Attraction, Tourism Service`.

---

## 4. Testing

### 4.1 Start
```bash
git checkout feature/member-2
npm run setup             # first time / after pulling
npm run seed:locations    # shared beaches, hotels, restaurants, attractions
npm run dev
```
First start shows `🚻 Seeded 29 sample beach facilities`, `Linked 29 facilities to beaches` and
`⭐ Seeded 10 sample tourism services`. (If locations were seeded *after* the first start, restart
the backend once so facilities get linked.) Check http://localhost:5001/api/feature2/status.

### 4.2 Automated API test (≈45 checks)
```bash
cd backend
node features/feature2/scripts/modules34SmokeTest.js
# include staff checks (make the user admin first with makeAdmin.js — see sos/README.md):
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=yourpass node features/feature2/scripts/modules34SmokeTest.js
# Windows PowerShell:
# $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="yourpass"; node features/feature2/scripts/modules34SmokeTest.js
```
Expected last line `✅ N passed, 0 failed`. Test reviews are deleted afterwards; the tested facility
ends back at AVAILABLE. Use your development database.

### 4.3 Manual — Module 3 (Beach Facilities)
1. **Beach Facilities** tab → Laboni Beach is selected; chips show *usable/total* per beach.
2. Summary tiles show e.g. *Toilets 1 of 2 usable · 1 out of service*. Click a tile to filter.
3. Try filters: type chips, **Any status → Usable**, **Open now**, **Wheelchair accessible**, **Free**.
4. Click **Report status** on an available toilet → **Out of service** → *Send report* stays
   disabled until you choose an issue or write a note → send → "unconfirmed" warning on the card.
5. In an incognito window, log in as a second user and report the same → the status flips to
   **Out of service — updated just now by travellers**.
6. **Near me** (or Chrome DevTools → Sensors → `21.4272, 92.0058`) → "Nearest usable right now"
   shows the closest working toilet, shower, water point… with distance.
7. Admin: **Details → Staff: set official status**, and **Needs attention** lists problem facilities.
   Try reporting right after a staff update — it stays unconfirmed (60-minute staff priority).
8. Refresh after 60 s or press **Refresh** — the page also auto-refreshes every minute.

### 4.4 Manual — Module 4 (Ratings & Reviews)
1. **Ratings & Reviews** → pick a hotel → **Write a review** → stars + comment (≥10 chars) → publish.
2. Pick **Tourism services → Maheshkhali Speedboat Service** and review it.
3. Edit / delete your review; **My reviews** lists all of yours.
4. Second account: **Helpful** and **Report**. Admin: **Moderation**.
5. From Beach Facilities, **Rate this beach** opens the beach in the reviews tab.

### 4.5 Check MongoDB Atlas
`cse471_db` → `f2_beach_facilities`, `f2_facility_reports`, `f2_reviews`, `f2_rating_summaries`,
`f2_tourism_services`. Indexes: `location_2dsphere` on facilities, the TTL index on
`f2_facility_reports.createdAt`, unique `user_1_targetType_1_target_1` on reviews.

---

## 5. Commit & push to `feature/member-2`
```bash
git checkout feature/member-2
git pull origin feature/member-2
git status                       # make sure NO .env file is listed
git add backend/features/feature2 frontend/src/features/feature2
git commit -m "feat(feature2): beach facility status tracker and rating & review system"
git push origin feature/member-2
```
