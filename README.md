# HireMe 🚀

**HireMe** is a full-stack job hiring, talent discovery, and subscription platform built with **Next.js (App Router)** and **Express + MongoDB**, featuring role-based dashboards for **Job Seekers**, **Employers**, and **Admins**, **Better Auth** authentication, **Stripe** membership tiers, and RBAC-protected REST APIs.

---

## 📁 Monorepo Structure

```text
HireMe/
├── app/                          # Frontend & Auth/Checkout Server (Next.js 16 + Turbopack)
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   ├── auth/[...all]/        # Better Auth API handler
│   │   │   │   └── checkout_sessions/    # Stripe Checkout session creation
│   │   │   ├── components/               # Navbar, Footer, Hero, JobCard, Sidebar, Dialogs
│   │   │   ├── company/                  # Verified Companies Directory (/company)
│   │   │   ├── dashboard/
│   │   │   │   ├── seeker/               # Overview, Saved Jobs, Applications, Billings, Profile, Settings, Resume
│   │   │   │   ├── employer/             # Overview, Create Job, Manage Jobs, Applications, Company Profile
│   │   │   │   └── admin/                # Command Center, Users, Companies, Jobs, Payments, Profile, Settings
│   │   │   ├── jobs/                     # Public Jobs Feed & filters (/jobs)
│   │   │   ├── pricing/                  # Seeker Pro/Premium plans & Stripe success handler
│   │   │   ├── Login/ & SignUp/          # Email/Password + Google OAuth flows
│   │   │   └── terms/ & privacy/         # Legal policy pages
│   │   └── lib/
│   │       ├── actions/                  # Authenticated client API helpers
│   │       ├── auth.js                   # Better Auth server configuration & role hooks
│   │       ├── auth-client.js            # Better Auth React client
│   │       ├── core/server.js            # Server session & role guard helpers
│   │       └── stripe.js                 # Stripe SDK client
│   ├── next.config.mjs
│   └── package.json
│
└── web/                          # Backend REST API (Express 5 + MongoDB + Vercel Serverless)
    ├── middleware/
    │   └── verifyToken.js                # Cookie + Bearer token verification & RBAC middlewares
    ├── routes/
    │   ├── userRoutes.js                 # Self profile (/me) & Admin user management
    │   ├── jobRoutes.js                  # Job CRUD, employer ownership & admin moderation
    │   ├── appRoutes.js                  # Seeker applications, employer pipeline & priority sorting
    │   ├── savedRoutes.js                # Seeker bookmarked jobs
    │   └── payRoutes.js                  # Stripe verification, plan entitlements & billing history
    ├── index.js                          # Express app & MongoDB connection (Vercel serverless-ready)
    ├── vercel.json                       # Vercel Node serverless routing config
    └── package.json
```

---

## ✨ Key Features

- **Role-Based Access Control (3 Workspaces)**:
  - **Job Seekers**: Browse & filter jobs, save listings, apply with application-limit & subscription awareness, build/attach resumes, manage profile/settings, and track billing invoices.
  - **Employers**: Post new roles, manage listings, review priority-ranked applicants (`VIP > Pro > Normal`), update application statuses with notes, and manage organization branding.
  - **Admins**: Inspect and update user roles/plans, audit employer companies, feature or moderate job postings, track verified Stripe revenue, and manage admin profile/governance settings.
- **Security & API Protection**:
  - `verifyToken` authenticates requests via `Authorization: Bearer <token>` or Better Auth session cookies.
  - `verifySeeker`, `verifyEmployer`, `verifyAdmin`, and `verifyAdminOrEmployer` enforce strict endpoint access and resource ownership.
  - Sign-up/login hooks block self-assignment of the `admin` role (`admin` role updates are restricted to existing admins).
- **Stripe Subscriptions**:
  - **Normal (Free)**, **Pro**, and **Premium VIP** candidate tiers via Stripe Checkout with server-side session verification and duplicate-purchase prevention.
- **Responsive Dark & Light UI**:
  - Tailwind CSS v4 themes with persistent Light/Dark switching, ambient grid/aurora backgrounds, mouse spotlight effects, and mobile-ready navigation/sidebars.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js `16.4.6` (App Router, Turbopack, Cache Components, React Compiler), React `19`, Tailwind CSS `v4`
- **Backend**: Node.js (ESM), Express `5.3`, CORS
- **Database**: MongoDB (`mongodb` driver)
- **Authentication**: Better Auth (`better-auth`, `@better-auth/mongo-adapter`, `admin` plugin, Google OAuth + Email/Password)
- **Payments**: Stripe (`stripe`, `@stripe/stripe-js`)

---

## ⚙️ Environment Variables

### 1. Backend (`web/.env`)
```env
PORT=5000
DB_USERNAME=<your-mongodb-username>
DB_PASSWORD=<your-mongodb-password>
STRIPE_SECRET_KEY=<your-stripe-secret-key>
```

### 2. Frontend (`app/.env`)
```env
MONGODB_URI=<your-mongodb-connection-string>
BETTER_AUTH_SECRET=<your-random-auth-secret>
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000

GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>

STRIPE_SECRET_KEY=<your-stripe-secret-key>
STRIPE_PRO_PRICE_ID=<your-stripe-pro-price-id>
STRIPE_PREMIUM_PRICE_ID=<your-stripe-premium-price-id>
```

---

## 🚀 Running Locally

Open two terminals from the `HireMe/` root:

### Terminal 1 — Start Backend (`web/`)
```bash
cd web
npm install
node index.js
```
The Express API runs on `http://localhost:5000`.

### Terminal 2 — Start Frontend (`app/`)
```bash
cd app
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Verification Commands (Frontend)
```bash
cd app
npm run lint
npm run build
```

---

## ☁️ Deploying `web/` & `app/` on Vercel (Same Repo)

You can keep `web/` and `app/` inside this single repository by creating **two Vercel projects** from the same Git repo:

1. **Backend Project (`web`)**:
   - Import the repo in Vercel and set **Root Directory** to `web`.
   - Framework Preset: **Other** (`vercel.json` and `export default app` in `web/index.js` are already configured).
   - Add the `web/.env` variables (`DB_USERNAME`, `DB_PASSWORD`, `STRIPE_SECRET_KEY`).
   - Deploy and copy the backend URL (e.g., `https://hireme-api.vercel.app`).

2. **Frontend Project (`app`)**:
   - Import the same repo again in Vercel and set **Root Directory** to `app`.
   - Framework Preset: **Next.js**.
   - Add the `app/.env` variables, pointing `NEXT_PUBLIC_BACKEND_URL` to your deployed backend URL and `BETTER_AUTH_URL` / `NEXT_PUBLIC_BETTER_AUTH_URL` to your deployed frontend URL.

3. **Post-Deploy Configuration**:
   - Allow Vercel serverless IPs (`0.0.0.0/0`) in MongoDB Atlas **Network Access**.
   - Add your live frontend domain to `trustedOrigins` in `app/src/lib/auth.js` and to Authorized Redirect URIs in Google Cloud Console (`https://<your-frontend-domain>/api/auth/callback/google`).
