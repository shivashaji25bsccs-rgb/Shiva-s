# PawCover — Smart Pet Insurance Guide

PawCover is a full-stack web application that helps dog and cat owners compare, understand, and manage pet insurance — with a plain-language guide, pet profiles, vet document vault, claim tracking, and a central dashboard.

> **Sample data notice:** All insurance providers, premiums, waiting periods, and coverage terms are illustrative demo data. Always verify exact policy wording with a licensed insurer.

## Features

| Area | What you can do |
|---|---|
| **Compare Plans** | Filter by species, monthly budget, and coverage requirements; sort by premium, reimbursement, or waiting period; compare up to 3 plans side-by-side (premiums, deductible, co-payment, annual limit, accident/illness/specific-treatment waiting periods, exclusions, pros/cons). |
| **Recommendations** | Get top 3 sample plan matches for a pet using species, age, medical history, and budget, with transparent reasons and warnings. |
| **Plain-Language Guide** | Simple explanations of premium, waiting period, deductible, co-payment/reimbursement, claim limits, exclusions, pre-existing conditions, and treatment-specific waits; per-plan covered/not-covered lists, advantages, limitations, and important conditions; interactive policy Q&A explainer. |
| **My Pets** | Add/edit/delete multiple dog and cat profiles with name, breed, age, gender, medical history, and photo. |
| **Vet Bills & Documents** | Upload PDF/JPG/PNG invoices, receipts, prescriptions, and medical records; organise by pet, treatment date, and category; filter and export expenses as CSV. |
| **Claims** | Submit claims with a required-document checklist and attachments; see missing-document alerts, status progress (Submitted → Under Review → Approved/Completed, or Rejected), and full claim history. |
| **Dashboard** | Registered pets, active policies, monthly/annual premium summary, recent vet bills, pending and completed claims, renewal reminders, and quick actions. |
| **Accounts & Notifications** | Local email/password registration and login (JWT + scrypt password hashing), claim/renewal/missing-document notifications, and custom reminders. |

## Tech stack

- **Frontend:** React 19 + Vite 6 + Tailwind CSS 4 + lucide-react
- **Backend:** Node.js 22+ (built-in `node:sqlite`), Express, JWT, Multer
- **Storage:** SQLite database (`backend/pawcover.db`) and uploaded files (`backend/uploads/`), both created automatically on first run

## Local host

From `Source-Code/`, start both servers with one command:

```powershell
cd Source-Code
npm install --prefix backend
npm install --prefix frontend
npm run dev
```

| Local host URL | Serves |
|---|---|
| **http://localhost:5173** | Vite dev server (hot reload), proxies `/api` to port 5000 |
| **http://localhost:5000** | Express API (`/api/...`) **and** the built frontend when `frontend/dist/` exists |
| **http://localhost:5000/api/plans** | Sample plan catalog JSON (quick health check) |

Optional single-server mode (production-style): run `npm run build` then `npm start` and open **http://localhost:5000**.

Open the local host URL, register an account, add a pet, and explore the app. Set `PORT` or `WEB_PORT` to change the default ports (5000 / 5173).

Set `JWT_SECRET` in the environment to override the development signing key before deploying.

## Project layout

```
Source-Code/
  backend/
    db.js                    # SQLite schema, sample plan seed, additive migrations
    server.js                # REST API (auth, pets, plans, recommendations, guide, bills, claims, dashboard, notifications)
    middleware/auth.js       # Password hashing and JWT auth
    uploads/                 # Uploaded bills and claim documents (created on start)
  frontend/
    src/App.jsx              # Navigation shell (sidebar + mobile bottom nav)
    src/api.js               # Authenticated fetch helper
    src/pages/               # Auth, Dashboard, Pets, Plans, Guide, Bills, Claims, Notifications
    src/components/          # Dog and cat SVG illustrations
```
