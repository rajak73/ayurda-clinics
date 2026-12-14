# Ayurda Clinics

A full-stack clinic management system built with React, Node.js, Express, and MySQL.

## Features

### Patient Features

* User Registration & Login
* Browse Doctors
* View Services
* Book Appointments
* Receive Email Notifications
* View FAQs and Testimonials

### Admin Features

* Admin Authentication
* Manage Doctors
* Manage Services
* Manage FAQs
* Manage Testimonials
* View Registered Patients
* Manage Appointments

## Tech Stack

### Frontend

* React
* Vite
* Tailwind CSS
* Axios

### Backend

* Node.js
* Express.js
* JWT Authentication
* Nodemailer

### Database

* MySQL (Railway)

### Deployment

* Frontend: Render
* Backend: Render
* Database: Railway

## Project Structure

```text
ayurda-clinics/
├── frontend/
├── backend/
├── README.md
├── render.yaml
└── DEPLOYMENT.md
```

## Installation

### Clone Repository

```bash
git clone <repository-url>
cd ayurda-clinics
```

### Backend Setup

```bash
cd backend
npm install
npm start
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

Copy `.env.example` to `backend/.env` and fill it in. The most important ones:

| Variable | Required | Purpose |
|---|---|---|
| `JWT_SECRET` | yes | Signs login tokens. The server refuses to start without it. |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` (or Railway's `MYSQL*`) | yes | MySQL connection (pooled). |
| `FRONTEND_URL` | yes in production | Allowed CORS origin and links in emails. `CORS_ORIGINS` (comma-separated) can add more. |
| `NODE_ENV` | production | Set to `production` on the server. |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | for payments | Without them, payment orders return 503 in production. |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | first deploy | Creates the first admin only when no admin exists (password 12+ chars). Remove after first login. |
| `ALLOW_MOCK_PAYMENTS` | dev only | `true` enables fake payments locally when no Razorpay keys are set. Ignored in production. |
| `SMTP_*`, `TWILIO_*`, `ADMIN_EMAIL` | optional | Email / WhatsApp notifications. |

## Security notes

- Payment verification is decided only on the server: the Razorpay signature is checked with a constant-time comparison, the order id must match the one stored for the appointment, and only the patient who owns the appointment can create or verify its payment.
- Login and registration are rate limited per IP (in memory; move to a shared store if you run several instances).
- There is no default admin password. Use `SEED_ADMIN_*` for the first account.

## Tests

```bash
cd backend
npm test        # node:test, uses an in-memory fake database (no MySQL needed)
```

## Admin Panel

Admin routes are available under:

```text
/admin/login
/admin/dashboard
```

## Deployment

Refer to `DEPLOYMENT.md` for complete deployment instructions.

## Author

Raja Kumar
