# TaskPilot – AI-Powered Job Application Assistant & Subscription Platform

> **Internship MVP Demonstration Prototype**  
> A clean, responsive, and functional single-page web prototype engineered for college students and fresh graduates to manage their job search, verify role eligibility, generate customized application materials, and track interview progress.

---

## 📌 Project Overview

**TaskPilot** addresses the primary friction points faced by college students entering the workforce:
1. **Scattered job search & uncertainty**: Difficulty understanding whether their academic degree and current skills match entry-level and internship job requirements.
2. **Generic resume submissions**: Sending one-size-fits-all resumes that get filtered out by recruiters or ATS systems.
3. **Disorganized tracking**: Losing track of application dates, interview stages, and follow-ups across dozens of career portals.
4. **Subscription transparency**: Providing clear, affordable tier options tailored to student budgets.

> **Important MVP Note:**  
> This application is an **internship frontend MVP demonstration**. It operates entirely in the browser using HTML5, CSS3, Vanilla JavaScript, and `localStorage`. It does **not** connect to paid external APIs, live job scrapers, live AI models, or real payment gateways. All opportunities and plan activations are simulated demonstrations.

---

## 🛠️ Technology Stack

- **HTML5**: Semantic, accessible markup structure.
- **CSS3**: Custom design tokens, responsive CSS Grid and Flexbox layouts, modern typography, zero external UI framework dependencies.
- **Vanilla JavaScript (ES6+)**: Modular application state management, live skill matching algorithms, anti-hallucination document synthesis, and persistent `localStorage` synchronization.
- **LocalStorage API**: Full local client-side persistence for the student profile, saved jobs, application tracking pipeline, and subscription plans.
- **Zero Paid APIs / Zero Build Steps**: Runs immediately out of the box in any modern browser without npm installations, webpack, or backend servers.

---

## 🧭 The 5 Core Sections

### 1. Student Profile (`#profile`)
- **Academic & Contact Details**: Full name, email, phone number, college/university, degree/major, graduation year, and CGPA.
- **Interactive Skills Tagging**: Add skills via Enter/comma keys or one-click quick-add tags (JavaScript, Python, React, SQL, etc.).
- **Student Projects Manager**: Add, edit, and delete academic, capstone, or personal portfolio projects with title, tech stack, and description.
- **Resume File Upload Simulation**: Drag-and-drop or file browser zone supporting PDF, DOCX, and TXT files with file metadata feedback.
- **One-Click Demo Profile**: A "Load Demo Profile" button instantly populates realistic student data for quick evaluation.
- **Profile Strength Meter**: Real-time completeness score with tailored tips to optimize matching accuracy.

### 2. Job Matching & Eligibility (`#jobs`)
- **Curated Demonstration Listings**: Diverse sample internship and entry-level opportunities across Software Engineering, Frontend, Backend, Data Analytics, QA, and UI/UX.
- **Live Match Scoring Algorithm**: Evaluates exact and fuzzy skill alignment between the user's saved profile and the role's required (75% weight) and preferred (25% weight) skills.
- **Batch Eligibility Verification**: Cross-references the student's graduation year against the employer's target batch range.
- **Transparent Match Explanations**: Visual breakdown displaying matching skills (✓ green pills), missing skills (+ red pills), and actionable guidance.
- **Filtering & Search**: Search by keywords, filter by work mode (Remote, Hybrid, On-site), filter by role type (Internship, Entry-Level), or view saved/high-match jobs only.
- **Direct Pipeline Actions**: Save jobs, view complete role descriptions in a modal, or jump straight into the Resume Assistant or Application Tracker.

### 3. AI Resume Assistant (`#resume`)
- **Target Job Selector**: Select any opportunity to dynamically align application documents.
- **Customized Resume Professional Summary**: Synthesizes a high-impact, ATS-optimized 3-sentence summary highlighting the student's actual degree, graduation batch, matching skills, and relevant projects.
- **Customized Cover Letter**: Drafts a formal, persuasive cover letter addressed to the specific company's hiring team, dynamically citing 1–2 real student projects from the profile.
- **Strict Anti-Hallucination Guarantee**: Sourced **exclusively** from the student's verified profile data. Never invents nonexistent employers, fake metrics, or unverified certifications.
- **One-Click Copy & Export**: Instant clipboard copy with toast feedback and a one-click `.txt` file downloader.
- **Direct Application Tracking**: Add the targeted job directly into the Application Tracker from the assistant.

### 4. Application Tracker (`#tracker`)
- **KPI Metrics Dashboard**: Live counters for Total Applied, Shortlisted, Pending Review, and Rejected.
- **Dynamic Status Updates**: Interactive status dropdown in each table row (`Applied`, `Pending`, `Shortlisted`, `Rejected`) with instant `localStorage` persistence.
- **Search & Filter Tabs**: Filter applications by status tabs or search by company or position name.
- **Custom Application Logging**: Log off-campus or manual applications with role, company, work mode, date, and interview notes.
- **Edit & Delete Operations**: Full control to update notes or remove application records with confirmation dialogs.

### 5. Subscription & Pricing (`#subscription`)
Presents three realistic, student-focused subscription plans:

| Tier | Price | Included Capabilities |
| :--- | :---: | :--- |
| **FREE** | ₹0 / mo | Basic job matching, limited resume customisation (1 per day), application tracking |
| **PRO** *(Most Popular)* | ₹199 / mo | Advanced job matching, job-specific resume generation, customised cover letters, eligibility analysis, application insights |
| **PREMIUM** | ₹399 / mo | Everything in Pro, interview preparation, advanced career insights, priority application assistance |

- **Persistent Tier Management**: Shows the currently active plan across cards, sidebar pill, and topbar status badge.
- **Safe Activation Simulation**: Allows switching between plans with an interactive confirmation modal. No bank details or credit cards are ever requested.

---

## 🎨 Design System

- **Clean SaaS Dashboard Aesthetics**: White background (`#ffffff`), subtle slate background (`#f8fafc`), navy blue brand text (`#0f172a`, `#1e293b`), and vibrant teal accents (`#0d9488`, `#14b8a6`).
- **Typography & Spacing**: System font stack (`-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`) optimized for legibility and visual hierarchy.
- **Responsive Layout**: Fluid desktop sidebar with collapsible mobile drawer and touch-friendly controls.
- **Non-Distracting Feedback**: Lightweight toast notifications and clean modal dialogs without heavy libraries or bloated animations.

---

## 📁 Project Structure

```text
TaskPilot/
├── index.html        # Complete single-page application structure & modals
├── css/
│   └── style.css     # CSS3 styles, theme variables, layout & components
├── js/
│   ├── jobs.js       # Curated sample internship & entry-level job data
│   └── app.js        # Core application logic, routing, matching & storage
└── README.md         # Comprehensive project documentation
```

---

## 🚀 How to Run Locally

Because TaskPilot is built with pure web standards (HTML5, CSS3, Vanilla JS), no build steps or package managers are required.

### Option 1: Direct File Open
Double-click `index.html` or open it directly in Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari.

### Option 2: Local Static Server (Recommended)
You can run a lightweight local static server using Python or Node.js:

**Using Python 3:**
```powershell
python -m http.server 8080
```
Open your browser at `http://localhost:8080`.

**Using VS Code Live Server:**
Right-click `index.html` in VS Code and select **"Open with Live Server"**.

---

## 💾 LocalStorage Data Schema

All data persists in the browser under the following keys:

- `taskpilot_profile`: Stores student contact details, degree, graduation year, skills list, project items, and resume attachment info.
- `taskpilot_saved_jobs`: Stores array of saved job ID strings.
- `taskpilot_applications`: Stores array of tracked application objects with company, role, date, status, and notes.
- `taskpilot_subscription`: Stores active plan tier (`free`, `pro`, `premium`) and timestamp.

---

## ⚖️ License & Academic Disclaimer
Built as an internship MVP prototype demonstration. Demonstrates frontend architecture, state management, algorithm simulation, and responsive UI design for career assistance platforms.
