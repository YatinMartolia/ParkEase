# ParkEase — Local Parking Management System

ParkEase is a lightweight, local-first Parking Management System built for college project demonstrations and presentations on Windows laptops. It runs completely offline on a single local server using **SQLite (`parkease.db`)**, **Prisma ORM**, **Express.js**, and **React + Vite + Tailwind CSS**.

---

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@parkease.local` | `Admin@123` |
| **Parking Staff** | `staff1@parkease.local` | `Staff@123` |
| **Customer** | `customer1@parkease.local` | `Customer@123` |

*(You can also use the one-click Quick Demo Access buttons on the Login page.)*

---

## Quick Start (Windows)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Generate Prisma client & run database migrations:**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```
3. **Seed demo data (1 Admin, 2 Staff, 5 Customers, 15 Vehicles, 30 Slots, Sessions, Bookings, Payments):**
   ```bash
   npm run seed
   ```
4. **Start in Development Mode:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

5. **Production Build & Single-Server Start:**
   ```bash
   npm run build
   npm start
   ```
   - Open `http://localhost:5000` in your browser.

6. **Reset Demo Database:**
   ```bash
   npm run reset-demo
   ```

---

## LAN Demonstration Mode (Optional)

To allow another laptop on the same Wi-Fi network to access ParkEase:
1. Open `.env` and set:
   ```env
   LAN_MODE=true
   ```
2. Run `npm run build` and `npm start`. The terminal will print your local IPv4 address, e.g. `http://192.168.1.15:5000`.
3. **Windows Firewall:** If the other laptop cannot connect, allow Node.js or TCP Port `5000` in **Windows Defender Firewall → Advanced Settings → Inbound Rules**.
4. Database files (`parkease.db`) are never exposed over the network.

---

## API Endpoints Overview

- `POST /api/auth/login`, `POST /api/auth/signup`, `POST /api/auth/forgot-password`, `GET /api/auth/me`
- `GET /api/dashboard/admin`, `GET /api/dashboard/customer`
- `GET /api/parking/layout`, `POST /api/parking/areas`, `POST /api/parking/floors`, `POST /api/parking/slots`, `PATCH /api/parking/slots/:id`, `DELETE /api/parking/slots/:id`
- `GET /api/vehicles`, `GET /api/vehicles/lookup/:reg`, `POST /api/vehicles`, `PATCH /api/vehicles/:id`, `DELETE /api/vehicles/:id`
- `GET /api/sessions`, `POST /api/sessions/entry`, `GET /api/sessions/:id/preview-bill`, `POST /api/sessions/:id/exit`
- `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id/cancel`
- `GET /api/pricing`, `PUT /api/pricing/:vehicleType`
- `GET /api/reports/summary`, `GET /api/reports/export/csv`
- `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id/toggle`

---

## Sharing as a ZIP Archive

Before zipping the project to share:
1. Exclude `node_modules/`, `backend/dist/`, `frontend/dist/`, `.env`, and `prisma/parkease.db`.
2. On the new computer, extract the ZIP, copy `.env.example` to `.env`, and run:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate dev
   npm run seed
   npm run build
   npm start
   ```
