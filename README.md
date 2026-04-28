# SeatBook — Event Seat Booking System

A full-stack event seat booking system built with **React**, **Express**, and **MySQL**.

## Features

- 🔐 **Auth** — Register / login with bcrypt-hashed passwords and JWT sessions
- 🎟 **Seat Selection** — Click any available seat → it turns teal immediately
- ✅ **Confirmation Modal** — Beautiful popup confirming your booking details
- 🔒 **Concurrency Safe** — Pessimistic row-level locking (`SELECT … FOR UPDATE`) prevents double-booking
- 🎨 **Doodle Aesthetic** — Hand-crafted ink-on-cream design system (Nunito + JetBrains Mono)

## Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18, React Router 6, Vite 5 |
| Backend  | Node.js, Express 4 |
| Database | MySQL 8 (InnoDB) |
| Auth     | bcryptjs + jsonwebtoken |

## Quick Start

### 1. Database

```bash
mysql -u root -p < schema.sql
```

Then fix the demo user's password hash:

```bash
cd backend
node seed-demo-user.js
```

### 2. Backend

```bash
cd backend
cp .env.example .env      # fill in your DB credentials
npm install
npm run dev               # runs on http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev               # runs on http://localhost:5173
```

## Demo Account

```
Email:    demo@example.com
Password: password123
```

Or just sign up at `/login` to create your own account.

## Project Structure

```
DBMS/
├── schema.sql              # Full DB schema + seed data
├── backend/
│   ├── server.js           # Express app + all API routes
│   ├── db.js               # MySQL connection pool
│   ├── middleware/
│   │   └── auth.js         # JWT requireAuth middleware
│   ├── .env.example        # Copy to .env and fill in values
│   └── package.json
└── frontend/
    ├── index.html
    └── src/
        ├── App.jsx          # Root with routing + Navbar
        ├── doodle.css       # Global design system
        ├── context/
        │   └── AuthContext.jsx
        └── components/
            ├── AuthPage.jsx   # Login / Sign-up
            ├── Home.jsx       # Event listing
            ├── SeatMap.jsx    # Seat selection
            └── ConfirmModal.jsx
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Create account, get JWT |
| POST | `/api/auth/login` | — | Login, get JWT |
| GET  | `/api/auth/me` | ✅ | Get current user |
| GET  | `/api/events` | — | List all events |
| GET  | `/api/seats/:eventId` | — | Seat availability for event |
| POST | `/api/book-seat` | ✅ | Book a seat (ACID transaction) |
