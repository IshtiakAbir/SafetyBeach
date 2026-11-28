# SafetyBeach — Team Collaboration & Git Workflow Guide

> **Course:** CSE471 | **Project:** SafetyBeach  
> This guide provides step-by-step instructions for all 4 team members on how to collaborate, develop, and integrate features smoothly using Git, GitHub, and Antigravity.

---

## Table of Contents
1. [Team Architecture & Ownership](#1-team-architecture--ownership)
2. [Step-by-Step Member Onboarding](#2-step-by-step-member-onboarding)
3. [Branching Strategy](#3-branching-strategy)
4. [Daily Development Workflow](#4-daily-development-workflow)
5. [Creating Meaningful Commits](#5-creating-meaningful-commits)
6. [Creating & Reviewing Pull Requests](#6-creating--reviewing-pull-requests)
7. [Keeping Your Branch Updated with Main](#7-keeping-your-branch-updated-with-main)
8. [Resolving Merge Conflicts Safely](#8-resolving-merge-conflicts-safely)
9. [Important Team Rules](#9-important-team-rules)
10. [Faculty Assessment Note](#10-faculty-assessment-note)

---

## 1. Team Architecture & Ownership

To ensure that each member can work independently without blocking teammates:

| Member | Assigned Branch | Frontend Workspace | Backend Workspace | Pre-registered Route | API Endpoint |
|---|---|---|---|---|---|
| **Member 1 (Leader)** | `feature/member-1` | `frontend/src/features/feature1` | `backend/features/feature1` | `/dashboard/feature1` | `/api/feature1` |
| **Member 2** | `feature/member-2` | `frontend/src/features/feature2` | `backend/features/feature2` | `/dashboard/feature2` | `/api/feature2` |
| **Member 3** | `feature/member-3` | `frontend/src/features/feature3` | `backend/features/feature3` | `/dashboard/feature3` | `/api/feature3` |
| **Member 4** | `feature/member-4` | `frontend/src/features/feature4` | `backend/features/feature4` | `/dashboard/feature4` | `/api/feature4` |

*Note: The backend runs on port 5001 and the frontend runs on port 5173.*

---

## 2. Step-by-Step Member Onboarding

### Step 2.1 — Accept GitHub Collaborator Invitation
1. Check your email for the GitHub invitation from the repository owner or visit the repository URL on GitHub.
2. Click **Accept Invitation**.

### Step 2.2 — Clone the Repository
Open PowerShell or your terminal and clone the repository:
```bash
git clone <GITHUB_REPOSITORY_URL>
cd safetybeach
```

### Step 2.3 — Configure Your Personal Git Identity
Make sure Git knows who is making the commits on your computer (this is how CSE471 faculty will identify your work):
```bash
git config user.name "Your Full Name"
git config user.email "your.university.email@example.com"
```

### Step 2.4 — Install Dependencies
Run the universal setup script from the root of the project:
```bash
npm run setup
```

### Step 2.5 — Configure Your Database Credentials
1. Copy the example file:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Open `backend/.env` and paste your individual MongoDB Atlas URI provided for `Cluster0 / cse471_db`.
3. Save the file. **Note:** `backend/.env` is ignored by Git and will NEVER be committed.

### Step 2.6 — Test Running the Application
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser. Verify the landing page and dashboard.

---

## 3. Branching Strategy

Our repository uses a protected `main` branch and 4 feature branches:

```text
main (Common Foundation & Production-Ready Integrated Features)
 ├── feature/member-1 (Member 1 Workspace)
 ├── feature/member-2 (Member 2 Workspace)
 ├── feature/member-3 (Member 3 Workspace)
 └── feature/member-4 (Member 4 Workspace)
```

- **NEVER push directly to `main`!**
- All features enter `main` exclusively through GitHub Pull Requests (PRs).

To create and switch to your assigned feature branch:
```bash
# For Member 1:
git checkout -b feature/member-1

# For Member 2:
git checkout -b feature/member-2

# For Member 3:
git checkout -b feature/member-3

# For Member 4:
git checkout -b feature/member-4
```

Verify your current branch:
```bash
git branch
```

---

## 4. Daily Development Workflow

1. **Before writing code, verify you are on your branch:**
   ```bash
   git branch
   ```
2. **Develop exclusively inside your folders:**
   - Frontend components: `frontend/src/features/featureX/`
   - Backend APIs: `backend/features/featureX/`
3. **Reuse common elements:**
   - Design System: `frontend/src/components/ui/` (Button, Card, Input, Alert, Loader)
   - Authenticated User info: `useAuth()` hook from `frontend/src/auth/AuthContext`
   - API client: `api` from `frontend/src/services/api`
   - Backend Protected routes: `protect` middleware from `backend/middleware/authMiddleware.js`
4. **Check what files you have modified:**
   ```bash
   git status
   ```

---

## 5. Creating Meaningful Commits

Commit early and commit often. Each commit should represent one logical unit of work.

```bash
# Check modified files
git status

# Stage your changed files (DO NOT stage secrets)
git add frontend/src/features/featureX/ backend/features/featureX/

# Commit with a clear, descriptive message
git commit -m "feat(featureX): implement beach condition rating component and API route"
```

Good commit message format:
- `feat(feature1): add live tide forecast chart`
- `fix(feature2): correct lat-long coordinate parsing in beach search`
- `docs: update feature 3 API documentation`

---

## 6. Creating & Reviewing Pull Requests

When your assigned feature is complete or ready for integration:

### Step 6.1 — Push your branch to GitHub
```bash
git push -u origin feature/member-X
```

### Step 6.2 — Open a Pull Request on GitHub
1. Go to your repository on GitHub.
2. Click **Pull requests** > **New pull request**.
3. Set base: `main` ← compare: `feature/member-X`.
4. Provide a clear title and description:
   - What functionality was implemented?
   - How was it tested?
   - Screenshots or API responses.
5. Request review from the Team Leader (Member 1).

### Step 6.3 — Review and Merge
- At least one teammate or the Team Leader must review the code.
- Ensure that the feature does not break common foundation components.
- Click **Merge pull request** (or Squash and merge).

---

## 7. Keeping Your Branch Updated with Main

When another member's feature is merged into `main`, update your local branch so you have their latest code:

```bash
# 1. Switch to main
git checkout main

# 2. Pull the latest merged changes from GitHub
git pull origin main

# 3. Switch back to your feature branch
git checkout feature/member-X

# 4. Merge main into your feature branch
git merge main
```

---

## 8. Resolving Merge Conflicts Safely

If Git reports a conflict during `git merge main`:

1. Run `git status` to identify the conflicting files.
2. Open each conflicting file in Antigravity or VS Code.
3. Look for conflict markers:
   ```text
   <<<<<<< HEAD (Current change on your feature branch)
   your feature code
   =======
   incoming changes from main
   >>>>>>> main
   ```
4. Choose the appropriate code (or combine them) and delete the `<<<<<<<`, `=======`, and `>>>>>>>` markers.
5. Save the file.
6. Stage the resolved file:
   ```bash
   git add path/to/resolved-file
   ```
7. Complete the merge commit:
   ```bash
   git commit -m "chore: resolve merge conflict with main"
   ```
8. Push your updated branch:
   ```bash
   git push origin feature/member-X
   ```

---

## 9. Important Team Rules

1. **Folder Boundary Rule:** Do not edit files in another member's `featureX` folder without their permission.
2. **Shared Files Rule:** Before modifying `App.jsx`, `server.js`, or `globals.css`, consult the Team Leader.
3. **No Credential Leaks:** Never commit `.env` files or API keys. Always verify with `git status` before `git commit`.
4. **Database Safety:** Do not drop tables or delete other members' test records in `cse471_db`.
5. **No Direct Pushes to Main:** All code must go through Pull Requests.

---

## 10. Faculty Assessment Note

> ⚠️ **Important for CSE471 Evaluation:**
> Pushing code to GitHub does **not** automatically host or deploy your MERN website to the internet. It stores your source code and version history.
>
> The university faculty will evaluate your individual contribution by examining:
> 1. Your individual Git commits on your `feature/member-X` branch.
> 2. Your Pull Requests with descriptive summaries and code reviews.
> 3. Your individual code in `frontend/src/features/featureX` and `backend/features/featureX`.
