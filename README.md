# Faculty Office Hour Booking System

A RESTful backend API built with **Node.js**, **Express**, and **MongoDB** for managing faculty office-hour schedules and student appointment bookings, featuring JWT authentication, role-based access control, and atomic double-booking prevention.

---

## Features

- **JWT Authentication & Role-Based Access Control (RBAC):** Secure registration and login with `bcryptjs` password hashing and role guards (`student`, `faculty`, `admin`).
- **Faculty Slot Management:** Faculty members can create, view, update, and delete office-hour slots. Editing or deleting a slot that is already booked is prevented.
- **Student Booking & Cancellation:** Students can browse available unbooked slots (with optional `facultyId` and `date` filters), book appointments, view their booking history, and cancel bookings.
- **Atomic Double-Booking Prevention:** Uses `findOneAndUpdate({ _id: slotId, isBooked: false }, { isBooked: true })` inside a MongoDB transaction so concurrent booking requests cannot reserve the same slot.
- **Appointment Lifecycle Management:** Faculty can review incoming appointments and update their status (`pending` → `approved` / `rejected` → `completed`, or `cancelled`). Rejecting or cancelling an appointment automatically frees the slot.

---

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js (`^4.19.2`)
- **Database & ODM:** MongoDB with Mongoose (`^8.5.0`)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- **Utilities:** `dotenv`, `cors`, `nodemon` (dev)

---

## Project Structure

```text
faculty-office-hour-booking/
├── .gitignore
├── README.md
└── backend/
    └── faculty-appointment-system/
        ├── config/
        │   └── db.js                      # MongoDB connection setup
        ├── controllers/
        │   ├── appointmentController.js   # Booking, cancellation, status updates
        │   ├── authController.js          # User registration & login
        │   └── slotController.js          # Faculty slot CRUD & availability lookup
        ├── middleware/
        │   └── auth.js                    # JWT verification & role authorization
        ├── models/
        │   ├── Appointment.js             # Appointment schema
        │   ├── Slot.js                    # Office-hour slot schema
        │   └── User.js                    # User schema (student / faculty / admin)
        ├── routes/
        │   ├── appointmentRoutes.js       # Appointment endpoints
        │   ├── authRoutes.js              # Auth endpoints
        │   └── slotRoutes.js              # Slot endpoints
        ├── utils/
        │   └── generateToken.js           # JWT helper
        ├── .env.example                   # Environment variable template
        ├── package.json
        └── server.js                      # Express app entry point
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/) (local instance or MongoDB Atlas connection string)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Janhaviadmane07/faculty-office-hour-booking.git
   cd faculty-office-hour-booking/backend/faculty-appointment-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy `.env.example` to `.env` and update the values for your environment:
   ```bash
   cp .env.example .env
   ```

   | Variable | Description | Default |
   |---|---|---|
   | `PORT` | Port the Express server listens on | `5000` |
   | `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/faculty_booking` |
   | `JWT_SECRET` | Secret key used to sign JWT tokens | — |
   | `JWT_EXPIRES_IN` | JWT token expiration duration | `7d` |

4. **Run the server**
   ```bash
   # Development mode (with nodemon)
   npm run dev

   # Production mode
   npm start
   ```

   The API will be available at `http://localhost:5000`.

---

## Database Models

- **User:** `name`, `email`, `password` (hashed), `role` (`student` | `faculty` | `admin`), `department`, `specialization`, `semester`
- **Slot:** `faculty` (ref `User`), `date`, `startTime`, `endTime`, `isBooked`
- **Appointment:** `student` (ref `User`), `faculty` (ref `User`), `slot` (ref `Slot`), `status` (`pending` | `approved` | `rejected` | `completed` | `cancelled`), `reason`

---

## API Reference

Protected routes require the HTTP header:
```http
Authorization: Bearer <token>
```

### Health Check

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | Returns API status message |

### Authentication

| Method | Endpoint | Access | Request Body |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `{ name, email, password, role, department?, specialization?, semester? }` |
| `POST` | `/api/auth/login` | Public | `{ email, password }` |

Both endpoints return `{ user, token }`.

### Faculty — Slot Management

| Method | Endpoint | Access | Request Body / Notes |
|---|---|---|---|
| `POST` | `/api/faculty/slots` | Faculty | `{ date, startTime, endTime }` |
| `GET` | `/api/faculty/slots` | Faculty | Returns all slots created by the authenticated faculty member |
| `PUT` | `/api/faculty/slots/:id` | Faculty | `{ date?, startTime?, endTime? }` (blocked if already booked) |
| `DELETE` | `/api/faculty/slots/:id` | Faculty | Deletes an unbooked slot (blocked if already booked) |

### Students — Browsing & Booking

| Method | Endpoint | Access | Request Body / Notes |
|---|---|---|---|
| `GET` | `/api/available-slots` | Authenticated | Optional query params: `?facultyId=&date=` (unbooked slots only) |
| `POST` | `/api/book-slot` | Student | `{ slotId, reason? }` |
| `PUT` | `/api/cancel-booking/:id` | Student / Faculty / Admin | Cancels the appointment and frees the slot |
| `GET` | `/api/my-bookings` | Student | Returns the student's appointment history |

### Faculty — Appointment Management

| Method | Endpoint | Access | Request Body / Notes |
|---|---|---|---|
| `GET` | `/api/faculty/appointments` | Faculty | Returns all appointments for the authenticated faculty member |
| `PUT` | `/api/faculty/appointments/:id/status` | Faculty | `{ status: "approved" \| "rejected" \| "completed" }` |

---

## Example Workflow

```bash
# 1. Register a faculty member
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Dr. Rao","email":"rao@college.edu","password":"pass123","role":"faculty","department":"CSE","specialization":"AI"}'

# 2. Faculty creates an office-hour slot
curl -X POST http://localhost:5000/api/faculty/slots \
  -H "Authorization: Bearer <FACULTY_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-07-13","startTime":"10:00","endTime":"10:30"}'

# 3. Student browses available slots
curl http://localhost:5000/api/available-slots \
  -H "Authorization: Bearer <STUDENT_TOKEN>"

# 4. Student books a slot
curl -X POST http://localhost:5000/api/book-slot \
  -H "Authorization: Bearer <STUDENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"slotId":"<SLOT_ID>","reason":"Discuss project"}'

# 5. Faculty approves the appointment
curl -X PUT http://localhost:5000/api/faculty/appointments/<APPOINTMENT_ID>/status \
  -H "Authorization: Bearer <FACULTY_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"status":"approved"}'
```
