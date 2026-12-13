# Feature 3 — Module 3 & Module 4 (Member 3)

## Module 3 — Vehicle Booking System
Travellers book a vehicle by choosing **vehicle type, pickup location, destination, date and time**.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/feature3/vehicles/types` | Public | Vehicle types, seats, pricing, booking rules |
| GET | `/api/feature3/vehicles/locations` | Public | Pickup/destination points (shared `locations` + `f3_facility_points`) |
| POST | `/api/feature3/vehicles/quote` | JWT | Real road route (**OSRM external API**) + fare & availability for every valid vehicle |
| POST | `/api/feature3/vehicles/bookings` | JWT | Create booking |
| GET | `/api/feature3/vehicles/bookings` / `?status=cancelled` | JWT | Active bookings (pending/confirmed) or the cancellation history + stats |
| GET | `/api/feature3/vehicles/bookings/:id` | JWT | Booking details |
| PATCH | `/api/feature3/vehicles/bookings/:id/cancel` | JWT | Cancel with a required `reason` (late fee 20% < 2h before pickup, waived for Voyager+) |

Lifecycle: **pending** (placed by the traveller) → **confirmed** by SafetyBeach Dispatch ~30 s later with a driver (instant for Premium) → optionally **cancelled** by the traveller with a reason. Every `statusHistory` entry records who made the change (`by`) and why (`note`).

Rules: pickup ≥ 30 min from now and ≤ 60 days ahead (Bangladesh time), passengers ≤ vehicle seats, valid BD mobile number,
speedboats only on island/jetty routes, 20% night surcharge 22:00–05:59, hourly capacity per vehicle type.

## Module 4 — Premium Membership System
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/feature3/premium/plans` | Public | Explorer ৳5/7d, Voyager ৳8/30d, Elite ৳10/90d, Platinum ৳199/365d + services |
| GET | `/api/feature3/premium/me` | JWT | Active membership, billing history, ride savings |
| POST | `/api/feature3/premium/bkash/checkout` | JWT | **Real bKash payment** — returns the bKash payment page URL |
| GET | `/api/feature3/premium/bkash/callback` | Public | bKash redirects here; executes payment, activates plan |
| POST | `/api/feature3/premium/subscribe` | JWT | Demo purchase with card / Nagad (simulated) |
| PATCH | `/api/feature3/premium/me/preferences` | Premium | Save interests, budget, travel style |
| PATCH | `/api/feature3/premium/me/auto-renew` | Premium | Toggle auto-renew |
| POST | `/api/feature3/premium/me/cancel` | Premium | Cancel membership + **instant refund** (bKash Refund API) |
| GET | `/api/feature3/premium/recommendations` | JWT | Full personalized AI recommendations + day plan for members; free preview (weather + top 2 picks) for others |
| GET | `/api/feature3/premium/deals?category=Hotel\|Restaurant` | JWT | Hotel/restaurant discount codes (locked preview for non-members) |
| GET/POST | `/api/feature3/premium/services/requests` | Premium | Request premium travel services (airport pickup, guide, lifeguard, charter…) |
| PATCH | `/api/feature3/premium/services/requests/:id/cancel` | JWT | Cancel a service request |

### Premium benefits wired into Module 3
* **Priority booking:** premium members get 2 extra reserved vehicles per hour slot and are confirmed instantly with a driver; standard bookings stay `pending` until a driver is assigned.
* **Ride discount:** 5% / 10% / 15% off every booking.
* **Free cancellation:** Voyager and Elite.

### bKash payments (real gateway)
Add to `backend/.env` (credentials are issued by bKash to a merchant account):
```
BKASH_BASE_URL=https://tokenized.sandbox.bka.sh/v1.2.0-beta   # live: https://tokenized.pay.bka.sh/v1.2.0-beta
BKASH_USERNAME=...
BKASH_PASSWORD=...
BKASH_APP_KEY=...
BKASH_APP_SECRET=...
```
* **Sandbox** credentials move test money between bKash test wallets only.
* **Real money is deducted only with LIVE merchant credentials** and the live base URL.
* Cancelling on the bKash page → nothing is charged. Cancelling the membership → the amount paid is refunded immediately
  through the bKash Refund API (if the refund fails, the membership stays active).

### Demo payment (card / Nagad — no real money)
Card `4242 4242 4242 4242`, any future expiry, any CVC. `4000 0000 0000 0002` simulates a decline.

## External APIs
* **OSRM Routing API** (`https://router.project-osrm.org`, free, no key) — real road distance & driving time for fares.
  Optional: set `OSRM_BASE_URL` (and `OSRM_TIMEOUT_MS`) in `backend/.env` to override. Falls back to a Haversine estimate if unreachable.
* **bKash Tokenized Checkout API** — create / execute / query / refund payments.
* **Open-Meteo Forecast API** (free, no key) — live Cox's Bazar weather that feeds the recommendation engine.

## MongoDB collections (cse471_db)
`f3_vehicle_bookings` (with `statusHistory`), `f3_premium_memberships` (with `refund`), `f3_premium_payments`, `f3_premium_service_requests`
