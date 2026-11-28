# SafetyBeach — Collaborative MERN Web Application

> **Course:** CSE471  
> **Team Size:** 4 Members  
> **Platform:** Web-based Beach Safety and Travel Assistance

---

## 1. Project Overview

SafetyBeach is a modern web application designed for beach tourists, travelers, and surfers to access coastal safety awareness, surf advisories, and trip planning assistance.

This repository hosts the **centralized, common MERN stack foundation** configured for collaborative 4-member group development. The architecture provides:
- **One Common Frontend:** React (Vite) with a cohesive coastal design system, routing, and shared UI library.
- **One Common Backend:** Node.js + Express REST API with centralized error handling and health monitoring.
- **One Centralized Database:** MongoDB Atlas (`cse471_db` on `Cluster0`), accessed with individual team credentials.
- **One Shared Authentication System:** Secure JWT authentication via HttpOnly cookies and bcrypt password hashing.
- **Four Independent Feature Modules:** Pre-wired frontend and backend workspaces allowing each member to develop without merge conflicts.

---

## 2. Team Member Workspaces & Branch Structure

Each member develops exclusively within their assigned workspace and Git branch:

| Member | Role | Frontend Workspace | Backend Workspace | Git Branch |
|---|---|---|---|---|
| **Member 1** | member1 | `frontend/src/features/feature1` | `backend/features/feature1` | `feature/member-1` |
| **Member 2** | Developer | `frontend/src/features/feature2` | `backend/features/feature2` | `feature/member-2` |
| **Member 3** | Developer | `frontend/src/features/feature3` | `backend/features/feature3` | `feature/member-3` |
| **Member 4** | Developer | `frontend/src/features/feature4` | `backend/features/feature4` | `feature/member-4` |

---

## 3. Technology Stack

### Frontend
- **Framework:** React.js 18 with Vite
- **Routing:** React Router v6
- **Icons:** Lucide React
- **API Client:** Centralized HTTP Client (`frontend/src/services/api.js`)
- **Theme/Styling:** Custom CSS design system with design tokens (`frontend/src/styles/theme.js`)

### Backend
- **Runtime:** Node.js (v22.x recommended)
- **Framework:** Express.js
- **Database ODM:** Mongoose
- **Security:** bcryptjs (password hashing), jsonwebtoken (JWT), cookie-parser
- **CORS:** Configured for cross-origin credentials (`http://localhost:5173`)

### Database
- **Provider:** MongoDB Atlas
- **Cluster:** Cluster0
- **Database:** `cse471_db`
- **Collection:** `users`

---

## 4. Architecture & Directory Structure

```text
SafetyBeach/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/              # Static images and icons
│   │   ├── auth/                # AuthContext & ProtectedRoute
│   │   ├── components/          # Reusable UI (Button, Card, Input, Alert, Loader)
│   │   ├── features/            # Isolated 4-member frontend workspaces
│   │   │   ├── feature1/        # Member 1 (Team Leader)
│   │   │   ├── feature2/        # Member 2
│   │   │   ├── feature3/        # Member 3
│   │   │   └── feature4/        # Member 4
│   │   ├── hooks/               # Custom reusable React hooks
│   │   ├── layouts/             # DashboardLayout and common shells
│   │   ├── pages/               # LandingPage, LoginPage, RegisterPage, DashboardOverview, NotFoundPage
│   │   ├── services/            # Centralized api.js HTTP client
│   │   ├── styles/              # Global CSS & theme tokens
│   │   ├── App.jsx              # Central router definition
│   │   └── main.jsx             # React entry point
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
│
├── backend/
│   ├── auth/                    # Centralized auth controllers & routes
│   ├── config/                  # Centralized db.js MongoDB connection
│   ├── features/                # Isolated 4-member backend API routers
│   │   ├── feature1/            # /api/feature1
│   │   ├── feature2/            # /api/feature2
│   │   ├── feature3/            # /api/feature3
│   │   └── feature4/            # /api/feature4
│   ├── middleware/              # authMiddleware.js & errorMiddleware.js
│   ├── models/                  # User.js (existing users collection)
│   ├── utils/                   # jwt.js token utilities
│   ├── server.js                # Express app initialization
│   ├── .env.example
│   └── package.json
│
├── .gitignore                   # Excludes node_modules, .env, build files
├── README.md                    # Project documentation
├── COLLABORATION.md             # Beginner Git & team development workflow
└── package.json                 # Root convenience scripts (setup, dev)
```

---

## 5. Prerequisites

Before running the application locally, ensure you have:
- **Node.js:** v18.0.0 or higher (v22.14.0 verified)
- **npm:** v9.0.0 or higher
- **Git:** Installed and configured with your name & email
- **MongoDB Atlas URI:** Provided by your team/faculty for `cse471_db`

---

## 6. Installation & Quick Start

### Step 1: Install Dependencies
Run the universal setup script from the root workspace:

```bash
npm run setup
```
*This installs root devDependencies (`concurrently`), backend packages (`express`, `mongoose`, `bcryptjs`, etc.), and frontend packages (`react`, `vite`, `lucide-react`, etc.).*

### Step 2: Configure Environment Variables
1. In the `backend` folder, duplicate `.env.example` as `.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Open `backend/.env` and replace `YOUR_MONGODB_CONNECTION_STRING` with your personal MongoDB Atlas connection URI:
   ```env
   PORT=5001
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/cse471_db?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_jwt_key_safetybeach_2026
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```

### Step 3: Run the Full Application
Start both frontend and backend concurrently:

```bash
npm run dev
```

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:5001](http://localhost:5001)
- **API Health Check:** [http://localhost:5001/api/health](http://localhost:5001/api/health)

---

## 7. Running Frontend and Backend Separately

If you prefer separate terminal windows:

### Backend Only:
```bash
cd backend
npm run dev
```
*(Runs on port 5001)*

### Frontend Only:
```bash
cd frontend
npm run dev
```
*(Runs on port 5173)*

---

## 8. Available API Endpoints

### System Endpoints
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/health` | Backend and database status check | Public |

### Authentication Endpoints
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register user (name, email, password) | Public |
| `POST` | `/api/auth/login` | Authenticate user & set HttpOnly cookie | Public |
| `POST` | `/api/auth/logout` | Clear session cookie | Public |
| `GET` | `/api/auth/me` | Fetch currently authenticated user | Protected (JWT) |

### Feature Workspaces Endpoints
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/feature1/status` | Feature 1 info & health | Public |
| `GET` | `/api/feature1/data` | Feature 1 sample protected endpoint | Protected (JWT) |
| `GET` | `/api/feature2/status` | Feature 2 info & health | Public |
| `GET` | `/api/feature3/status` | Feature 3 info & health | Public |
| `GET` | `/api/feature4/status` | Feature 4 info & health | Public |

---

## 9. Individual Development Rules

To prevent merge conflicts and preserve architecture integrity:
1. **Develop inside assigned folders:**
   - Frontend: `frontend/src/features/featureX`
   - Backend: `backend/features/featureX`
2. **Never modify shared configuration files** (`server.js`, `App.jsx`, `authMiddleware.js`, etc.) without consulting the Team Leader.
3. **Always branch off `main`** using your designated branch (`feature/member-X`).
4. **Never commit `.env` files** containing database credentials.
5. **Never drop collections** or reset shared database records in `cse471_db`.

Refer to [`COLLABORATION.md`](file:///e:/safetybeach/COLLABORATION.md) for detailed Git workflows and conflict resolution instructions.
