# Doctor Appointment Booking

Production-ready MVP for a multi-tenant doctor appointment booking SaaS inside the EasyDev ecosystem.

## Architecture

- `backend/`: NestJS API using MongoDB and Mongoose
- `frontend/`: Next.js doctor dashboard and public booking UI
- External dependencies:
  - EasyDev Auth Service for doctor authentication and JWT issuance
  - File Upload Service for prescription files

Each doctor is treated as a tenant. The backend scopes all protected records by `doctorId = authToken.sub`.

## Core Features

- Public booking link at `/book/:doctorId`
- Doctor dashboard for profile, appointments, schedule, patients, and prescriptions
- Atomic daily queue token assignment using MongoDB counter documents
- Slot collision prevention via a unique active-slot index on appointments
- Prescription uploads that store file URLs only

## Collections

- `doctor_profiles`
- `appointments`
- `schedules`
- `patients`
- `prescriptions`
- `booking_counters` for per-day token sequencing

## Local Run

1. Start the required external services:
   - EasyDev Auth Service
   - File Upload Service
2. Start MongoDB.
3. Copy the example env files:
   - `backend/.env.example` -> `backend/.env`
   - `frontend/.env.example` -> `frontend/.env.local`
4. Run the apps:

```bash
cd backend
pnpm install
pnpm start:dev
```

```bash
cd frontend
pnpm install
pnpm dev
```

## Docker

`docker-compose.yml` starts:

- MongoDB
- Backend on `http://localhost:3800`
- Frontend on `http://localhost:3001`

Auth and file uploads are intentionally left external, because they are shared EasyDev platform services.

## Key API Routes

Public:

- `GET /api/v1/doctor-profile/public/:doctorId`
- `GET /api/v1/appointments/public/:doctorId/slots?date=YYYY-MM-DD`
- `POST /api/v1/appointments/public/:doctorId/book`

Protected:

- `GET/PUT /api/v1/doctor-profile/me`
- `GET/PUT /api/v1/schedule/me`
- `GET /api/v1/appointments`
- `GET /api/v1/appointments/dashboard-summary`
- `PATCH /api/v1/appointments/:id/status`
- `GET /api/v1/patients`
- `GET /api/v1/prescriptions`
- `POST /api/v1/prescriptions/upload`