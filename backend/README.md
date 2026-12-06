# Sahulat Services Platform (MERN + Smart Polling)

Sahulat (**سہولت**) is a full-stack Pakistani household, health, and tutoring services platform built in **plain JavaScript** (React + Vite + Tailwind CSS + GSAP frontend, Node.js + Express + MongoDB/Mongoose + Multer + Cloudinary backend) and structured as two independent projects ready for separate Vercel deployments.

---

## 1. Architecture Map

```
Browser (React SPA on Vercel Project A)
  │
  ├── HTTPS REST + Bearer JWT (in-memory) ──▶ Express API (Vercel Project B: backend/index.js)
  │                                               ├── MongoDB Atlas (Mongoose cached connection)
  │                                               ├── Cloudinary (authenticated upload_stream)
  │                                               └── Smart Polling Endpoints (/bookings, /notifications, /track)
  └── Smart Polling Hook (useSmartPolling.js)
        - 5s active -> 15-25s idle backoff
        - Visibility & online listeners + AbortController
        - Stops automatically at Completed / Cancelled
```

### Pages & Routes (`frontend/src/pages/`)
| Route | Page | Access |
|---|---|---|
| `/` | `HomePage` | Public (EN / اردو switch, GSAP scroll reveals, quick tracker, catalog preview, policies) |
| `/services` | `ServicesPage` | Public (Search, category tabs, area filter, pagination, Booking modal) |
| `/track` & `/track/:trackingNumber` | `TrackBookingPage` | Public limited-info tracking view (smart-polled until terminal state) |
| `/login` | `LoginPage` | Public (JWT sign-in + Customer/Provider quick demo buttons; DB-assigned admins sign in here) |
| `/register` | `RegisterPage` | Public (Customer and Provider sign-up; Admin role assigned directly in MongoDB) |
| `/dashboard/customer` | `CustomerDashboardPage` | `customer` (Wallet balance/ledger, smart-polled bookings, Payment UI, reviews, notifications) |
| `/bookings/:id/receipt` | `BookingReceiptPage` | Authenticated owner/provider/admin (Printable receipt + scannable QR code) |
| `/dashboard/provider` | `ProviderDashboardPage` | `provider` (Cloudinary document upload, slot calendar, smart-polled job queue) |
| `/dashboard/admin` | `AdminDashboardPage` | `admin` (Analytics by status/category/area, simulated revenue, provider verification, CSV/Print export) |

---

## 2. Requirements Checklist

| Requirement | Status | Implementation Location |
|---|---|---|
| JWT Auth + bcrypt hashing + RBAC (`customer`, `provider`, `admin`) | Implemented | `backend/controllers/authController.js`, `backend/middleware/auth.js` |
| Admin sign-up strictly gated by invite code | Implemented | `backend/controllers/authController.js` (`ADMIN_INVITE_CODE`) |
| Provider onboarding with Multer `memoryStorage()` + Cloudinary | Implemented | `backend/middleware/upload.js`, `backend/controllers/providerController.js`, `backend/config/cloudinary.js` |
| Admin verifies/rejects providers; Verified badge on listings | Implemented | `backend/controllers/adminController.js`, `frontend/src/components/BookingModal.jsx` |
| Booking lifecycle (`SH-2026-0001`, 6 statuses, immutable history) | Implemented | `backend/models/Booking.js`, `backend/services/bookingService.js`, `backend/controllers/bookingController.js` |
| Real-time updates via Smart HTTP Polling (Vercel-compatible) | Implemented | `frontend/src/hooks/useSmartPolling.js`, `backend/controllers/notificationController.js` |
| Persistent notifications with unread count & mark-as-read | Implemented | `backend/models/Notification.js`, `frontend/src/components/NotificationPanel.jsx` |
| Simulated Sahulat Wallet Payment + UI + Idempotency | Implemented | `backend/services/paymentService.js`, `frontend/src/components/PaymentModal.jsx` |
| Receipt page per booking + scannable QR code -> public tracker | Implemented | `frontend/src/pages/BookingReceiptPage.jsx`, `frontend/src/pages/TrackBookingPage.jsx` |
| Reviews with rating aggregation (Stretch Goal) | Implemented | `backend/controllers/reviewController.js`, `frontend/src/components/ReviewModal.jsx` |
| Provider availability calendar with slot conflicts prevented (Stretch Goal) | Implemented | `backend/services/bookingService.js`, `frontend/src/pages/ProviderDashboardPage.jsx` |
| Admin dashboard analytics + search/filters + CSV/Print export | Implemented | `backend/controllers/adminController.js`, `frontend/src/pages/AdminDashboardPage.jsx` |
| Postman API Collection | Included | `backend/postman/Sahulat_API.postman_collection.json` |

---

## 3. Design & Implementation Assumptions

1. **Figma Screenshot & Dual-Theme Adaptation**: The attached reference screenshots (`pic1`–`pic4`) depicted a dark studio layout with bold typography, asymmetric bento grids, interactive 3-column capability switching, and geometric wireframe footers. Per the requirements, all features, roles, workflows, and copy follow the Sahulat PDF, while the UI supports a full **Light / Dark theme toggle** (`ThemeContext.jsx` + CSS custom properties in `frontend/src/styles/index.css`): **Dark Mode** pairs Light Green (`#95D582`) on a dark canvas (`#090B09`), and **Light Mode** pairs Dark Olive Green (`#2F4829`) on a soft light canvas (`#F6F7F4`).
2. **Smart HTTP Polling instead of Socket.IO**: Because Vercel Serverless Functions do not support persistent WebSocket/Socket.IO servers on the free Hobby tier, real-time booking updates, provider job alerts, and notification unread counts use adaptive HTTP smart polling (`useSmartPolling.js`) with `AbortController`, visibility/online gating, cursor fetching (`?since=`), and terminal-state stop conditions.
3. **Upload Limits on Vercel**: Multer uses `memoryStorage()` capped at `3.5 MB` per file to stay safely below Vercel's `4.5 MB` serverless payload limit after multipart overhead, verifying file magic bytes (`JPEG`, `PNG`, `PDF`) before streaming to Cloudinary as authenticated assets.
4. **In-Memory JWT Storage**: The frontend holds the Bearer JWT in React memory (`AuthContext` + `api.js`) rather than `localStorage` to mitigate XSS token theft; signing in or refreshing on a direct route redirects cleanly to `/login` when unauthenticated.

---

## 4. Prerequisites & Local Development

- **Node.js** `>= 20.0.0` and **npm**
- **MongoDB Atlas** (or local MongoDB URI)
- **Cloudinary** account (for live provider document uploads)

### Install Dependencies Independently
```bash
cd backend && npm install
cd ../frontend && npm install
```

### Configure Environment Variables
1. Copy `backend/.env.example` to `backend/.env` and fill in:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `ADMIN_INVITE_CODE` (default example: `SAHULAT-ADMIN-2026`)
   - `ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
2. Copy `frontend/.env.example` to `frontend/.env`:
   - `VITE_API_BASE_URL=http://localhost:5000/api`

### Seed Synthetic Sahulat Data Pack
```bash
cd backend
npm run seed
```
Seeded demo credentials (password `Sahulat@2026` for all):
- Customer: `customer@sahulat.pk`
- Verified Provider: `provider@sahulat.pk`
- Pending Provider: `hamza.tutor@sahulat.pk`
- Admin: `admin@sahulat.pk`

### Start Locally
Run in two terminals:
```bash
# Terminal 1 (Backend on :5000)
cd backend && npm run dev

# Terminal 2 (Frontend on :3000)
cd frontend && npm run dev
```
*(Or from the repository root, `npm run dev` starts both processes together for preview.)*

---

## 5. Deploying as Two Separate Vercel Projects

Deploy in this exact order so CORS and `VITE_API_BASE_URL` link cleanly:

### Step 1: Deploy Backend (`backend/`)
1. Create a new Vercel project and set **Root Directory** to `backend`.
2. Framework Preset: **Other** (uses `backend/vercel.json` routing all paths to `backend/index.js`).
3. Add Environment Variables in Vercel Project Settings:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<random-32+-char-secret>`
   - `ADMIN_INVITE_CODE=<your-admin-invite-code>`
   - `CLOUDINARY_CLOUD_NAME=<cloud-name>`
   - `CLOUDINARY_API_KEY=<api-key>`
   - `CLOUDINARY_API_SECRET=<api-secret>`
   - `ALLOWED_ORIGINS=http://localhost:3000` (updated in Step 3)
4. Deploy and copy your backend domain, e.g. `https://sahulat-api.vercel.app`.
5. Verify health endpoint: `GET https://sahulat-api.vercel.app/api/health` should return `{"ok":true,"dbConfigured":true,"dbConnected":true,...}`.

### Step 2: Deploy Frontend (`frontend/`)
1. Create a second Vercel project and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`, SPA rewrites via `frontend/vercel.json`).
3. Add Environment Variable:
   - `VITE_API_BASE_URL=https://sahulat-api.vercel.app/api` *(include `/api` without trailing slash)*.
4. Deploy and copy your frontend domain, e.g. `https://sahulat-web.vercel.app`.

### Step 3: Link CORS on Backend
1. Open the Backend Vercel project's Environment Variables and set:
   - `ALLOWED_ORIGINS=https://sahulat-web.vercel.app`
2. Redeploy the backend project once so the updated CORS allowlist takes effect.
