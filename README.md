# TaskPilot – AI-Powered Job Application Assistant & Subscription Platform

> **Full-Stack Student Career Workspace**  
> A clean, responsive web application engineered for college students and fresh graduates to manage their profile, verify role eligibility, securely store PDF resumes, synthesize tailored application materials, and track interview progress.

---

## 📌 Project Overview

**TaskPilot** addresses the primary friction points faced by college students entering the workforce:
1. **Scattered job search & uncertainty**: Difficulty understanding whether their academic degree and current skills match entry-level and internship job requirements.
2. **Generic resume submissions**: Sending one-size-fits-all resumes that get filtered out by recruiters or ATS systems.
3. **Disorganized tracking**: Losing track of application dates, interview stages, and follow-ups across dozens of career portals.
4. **Subscription transparency**: Providing clear, affordable tier options tailored to student budgets.

---

## 🛠️ Technology Stack

- **Frontend (`frontend/`)**: HTML5, CSS3 (custom navy/teal design tokens, responsive CSS Grid/Flexbox), and Vanilla JavaScript (ES6+) connected to same-origin backend APIs.
- **Backend (`backend/`)**: Node.js, Express, `pg` (`Pool` with SSL), `multer`, `dotenv`, and `@supabase/supabase-js`.
- **Database & Auth**: Supabase PostgreSQL (with Row Level Security and least-privilege `GRANT`s), Supabase Auth (email/password signup, login, logout, token verification), and private Supabase Storage (`resumes` bucket for PDF uploads).

---

## 📁 Project Structure

```text
TaskPilot-Collaborator/
├── frontend/
│   ├── index.html          # Single-page application shell, auth pages & modals
│   ├── css/
│   │   └── style.css       # Theme variables, layout, auth pages & components
│   ├── js/
│   │   ├── api.js          # Same-origin API client (sessionStorage token only)
│   │   ├── app.js          # UI logic, routing, matching & AI resume assistant
│   │   └── jobs.js         # Original sample job data reference
│   └── assets/             # Static frontend assets
├── backend/
│   ├── server.js           # Express app serving frontend & /api/* endpoints
│   ├── package.json        # Backend dependencies & npm scripts
│   ├── package-lock.json
│   ├── src/
│   │   ├── config/         # Environment loader, PostgreSQL pool & Supabase client
│   │   ├── middleware/     # Supabase Auth Bearer token verification (requireAuth)
│   │   ├── routes/         # Auth, profile/resume, projects, jobs, saved jobs, applications, subscriptions
│   │   ├── services/       # Business logic, DB queries & PDF Storage handling
│   │   ├── scripts/        # Database connection verification script
│   │   └── utils/          # Error & input validation helpers
│   └── database/
│       ├── schema.sql      # PostgreSQL schema, GRANTs, RLS & Storage policies
│       ├── seed.sql        # Subscription plans & sample job listings
│       └── migrations/     # Incremental schema migrations
├── .env.example            # Server environment variable template
├── .gitignore
└── README.md
```

---

## 🚀 How to Run Locally

### 1. Configure Environment Variables
Create a `.env` file at the **repository root** (next to `.env.example`):

```powershell
Copy-Item .env.example .env
```

Fill in `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Keep `.env` strictly at the root (never commit it or expose credentials in `frontend/`).

### 2. Install Backend Dependencies & Verify Database

```powershell
cd backend
npm install
npm run db:verify
```

### 3. Start the Application

```powershell
cd backend
npm start
```

Open your browser at `http://localhost:3000`. Express serves the frontend (`frontend/index.html`, `/css`, `/js`, `/assets`) and all `/api/*` endpoints on the same origin.

---

## 🔑 Key Features & API Overview

- **Authentication (`/api/auth/*`)**: Supabase Auth signup, login, logout, and `/me` token verification with lowercase email normalization and automatic profile + Free subscription provisioning.
- **Student Profile & PDF Resume (`/api/profile`, `/api/profile/resume*`)**: Profile details, skills tagging, project CRUD (`/api/projects`), and private PDF upload, view, download, replace, and delete via Supabase Storage.
- **Job Matching & Bookmarks (`/api/jobs`, `/api/saved-jobs`)**: Curated job filtering, live compatibility scoring, and user-scoped bookmarks.
- **AI Resume Assistant**: Synthesizes tailored resume summaries and cover letters strictly from the student's verified profile and projects.
- **Application Tracker (`/api/applications`)**: Full CRUD and status pipeline management (`Applied`, `Pending`, `Shortlisted`, `Rejected`).
- **Subscriptions (`/api/subscriptions/*`)**: Displays `FREE`, `PRO`, and `PREMIUM` plans and enforces server-side payment restriction on paid upgrades.
