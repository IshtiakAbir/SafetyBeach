# SafetyBeach — Shared Location Catalogue

> **For all 4 team members.** This document describes the shared location database, model, API endpoints, and seed data that every member can use in their own feature.

---

## Overview

The Location Catalogue is a shared backend resource that stores real tourist destinations around Cox's Bazar, Bangladesh. It was implemented by **Member 1** as part of the Favourite Beaches & Tourist Locations feature, but is intentionally designed to be reusable by all four team members.

---

## MongoDB Collection

| Field | Value |
|-------|-------|
| Database | `cse471_db` |
| Collection | `locations` |
| Environment | Configured via `backend/.env` → `MONGO_URI` |

---

## Location Schema

**File:** [`backend/models/Location.js`](./backend/models/Location.js)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | String | ✅ | Location name |
| `slug` | String | ✅ | URL-safe unique identifier |
| `category` | String | ✅ | One of: `Beach`, `Hotel`, `Restaurant`, `Tourist Attraction` |
| `shortDescription` | String | | One-line summary (shown in cards) |
| `description` | String | | Full paragraph description |
| `district` | String | | Administrative district |
| `division` | String | | Administrative division |
| `address` | String | | Full address string |
| `lat` | Number | | Latitude (approximate) |
| `lng` | Number | | Longitude (approximate) |
| `coverImage` | String | | Primary image URL (Unsplash) |
| `gallery` | [String] | | Additional image URLs |
| `tags` | [String] | | Search/filter tags |
| `highlights` | [String] | | Bullet-point highlights |
| `visitingInformation` | Object | | `bestSeason`, `openingHours`, `entryFee`, `howToReach`, `nearbyAttractions[]`, `tips[]` |
| `isActive` | Boolean | | Defaults to `true`; set `false` to hide a location |
| `createdAt` | Date | | Auto-managed by Mongoose |
| `updatedAt` | Date | | Auto-managed by Mongoose |

---

## API Endpoints

### Public Endpoints (no authentication required)

#### `GET /api/locations`

Returns a paginated list of locations.

**Query parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `category` | string | — | Filter by category (exact match) |
| `search` | string | — | Full-text search across name & description |
| `sort` | string | `name` | Sort field: `name`, `category`, `-createdAt` |
| `page` | number | `1` | Page number |
| `limit` | number | `12` | Results per page (max 50) |

**Example response:**
```json
{
  "locations": [
    {
      "_id": "...",
      "name": "Laboni Beach",
      "slug": "laboni-beach",
      "category": "Beach",
      "shortDescription": "The main town beach of Cox's Bazar...",
      "district": "Cox's Bazar",
      "coverImage": "https://images.unsplash.com/...",
      "tags": ["beach", "sunset", "seafood"],
      "isActive": true
    }
  ],
  "pagination": {
    "total": 21,
    "page": 1,
    "limit": 12,
    "pages": 2
  }
}
```

#### `GET /api/locations/:id`

Returns a single location by its MongoDB `_id`.

**Example response:**
```json
{
  "_id": "...",
  "name": "Inani Beach",
  "slug": "inani-beach",
  "category": "Beach",
  "description": "...",
  "highlights": ["Natural rock formations", "Crystal clear water"],
  "visitingInformation": {
    "bestSeason": "November to March",
    "howToReach": "CNG auto-rickshaw or bus from Cox's Bazar town (25 km south)",
    "tips": ["Visit at low tide", "Bring sunscreen"]
  },
  "lat": 21.2634,
  "lng": 92.0063,
  "gallery": ["https://..."]
}
```

---

## Seeded Data (21 locations)

Run once to populate the database:

```powershell
# From project root (E:\safetybeach)
npm run seed:locations
```

The script uses **upsert** (insert-or-update by `slug`) — safe to run multiple times.

### Categories seeded

| Category | Count | Example locations |
|----------|-------|-------------------|
| Beach | 5 | Laboni, Inani, Sugandha, Kolatoli, Patuartek |
| Tourist Attraction | 7 | Himchari National Park, Marine Drive, Ramu Buddhist Temple, Dulahazara Safari Park, Sonadia Island, Maheshkhali Island, Adinath Temple |
| Hotel | 4 | Long Beach Hotel, Sea Palace, Ocean Paradise, Hotel Mishkat |
| Restaurant | 5 | Jhaubon, Seafood Village, Mermaid Beach Café, Praasad Palace, Mermaid Eco Resort |

---

## File Ownership

| File | Owner | Type |
|------|-------|------|
| `backend/models/Location.js` | Member 1 | **Shared** — do not duplicate |
| `backend/controllers/locationController.js` | Member 1 | **Shared** |
| `backend/routes/locationRoutes.js` | Member 1 | **Shared** |
| `backend/scripts/seedLocations.js` | Member 1 | **Shared** |
| `backend/features/feature1/favourites/` | Member 1 | Member 1 exclusive |
| `frontend/src/features/feature1/` | Member 1 | Member 1 exclusive |

> **Important for teammates:** Do **not** create a new Location model in your own feature folder. Import directly from `../../models/Location.js` (from backend) or use the `/api/locations` endpoint from the frontend.

---

## How to Use in Your Feature (Backend)

```js
// In your feature's controller
import Location from '../../models/Location.js';  // relative to backend/features/featureN/

const beaches = await Location.find({ category: 'Beach', isActive: true });
```

---

## How to Use in Your Feature (Frontend)

```js
// Use the shared fetch utility or write your own
const response = await fetch('/api/locations?category=Beach&limit=5', {
  credentials: 'include',
});
const { locations } = await response.json();
```

---

*Last updated: November 2026 — Member 1*
