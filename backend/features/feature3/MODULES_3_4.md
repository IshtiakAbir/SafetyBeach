# Feature 3 — Module 3 & Module 4 (Member 3)

## Module 3 — Vehicle Booking System
Travellers book a vehicle by choosing **vehicle type, pickup location, destination, date and time**.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/feature3/vehicles/types` | Public | Vehicle types, seats, pricing, booking rules |
| GET | `/api/feature3/vehicles/locations` | Public | Pickup/destination points (shared `locations` + `f3_facility_points`) |
| POST | `/api/feature3/vehicles/quote` | JWT | Real road route (**OSRM external API**) + fare & availability for every valid vehicle |
| POST | `/api/feature3/vehicles/bookings` | JWT | Create booking |
| GET | `/api/feature3/vehicles/bookings?status=upcoming\|past\|cancelled` | JWT | My bookings + stats |
| GET | `/api/feature3/vehicles/bookings/:id` | JWT | Booking details |
| PATCH | `/api/feature3/vehicles/bookings/:id/cancel` | JWT | Cancel (late fee 20% < 2h before pickup, waived for Voyager/Elite) |

Rules: pickup ≥ 30 min from now and ≤ 60 days ahead (Bangladesh time), passengers ≤ vehicle seats, valid BD mobile number,
speedboats only on island/jetty routes, 20% night surcharge 22:00–05:59, hourly capacity per vehicle type.

## Module 4 — Premium Membership System
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/feature3/premium/plans` | Public | Explorer (৳499/30d), Voyager (৳1299/90d), Elite (৳3999/365d) + services |
| GET | `/api/feature3/premium/me` | JWT | Active membership, billing history, ride savings |
| POST | `/api/feature3/premium/subscribe` | JWT | Purchase / renew / upgrade (prorated credit) — simulated payment |
| PATCH | `/api/feature3/premium/me/preferences` | Premium | Save interests, budget, travel style |
| PATCH | `/api/feature3/premium/me/auto-renew` | Premium | Toggle auto-renew |
| POST | `/api/feature3/premium/me/cancel` | Premium | Cancel membership |
| GET | `/api/feature3/premium/recommendations` | Premium | Personalized AI travel recommendations + day plan |
| GET | `/api/feature3/premium/deals?category=Hotel\|Restaurant` | JWT | Hotel/restaurant discount codes (locked preview for non-members) |
| GET/POST | `/api/feature3/premium/services/requests` | Premium | Request premium travel services (airport pickup, guide, lifeguard, charter…) |
| PATCH | `/api/feature3/premium/services/requests/:id/cancel` | JWT | Cancel a service request |

### Premium benefits wired into Module 3
* **Priority booking:** premium members get 2 extra reserved vehicles per hour slot and are confirmed instantly with a driver; standard bookings stay `pending` until a driver is assigned.
* **Ride discount:** 5% / 10% / 15% off every booking.
* **Free cancellation:** Voyager and Elite.

### Demo payment (no real money)
Card `4242 4242 4242 4242`, any future expiry, any CVC. `4000 0000 0000 0002` simulates a decline.
bKash/Nagad: any valid BD number + 4–5 digit PIN. Only masked account details are stored.

## External APIs
* **OSRM Routing API** (`https://router.project-osrm.org`, free, no key) — real road distance & driving time for fares.
  Optional: set `OSRM_BASE_URL` (and `OSRM_TIMEOUT_MS`) in `backend/.env` to override. Falls back to a Haversine estimate if unreachable.
* **Open-Meteo Forecast API** (free, no key) — live Cox's Bazar weather that feeds the recommendation engine.

## MongoDB collections (cse471_db)
`f3_vehicle_bookings`, `f3_premium_memberships`, `f3_premium_service_requests`
