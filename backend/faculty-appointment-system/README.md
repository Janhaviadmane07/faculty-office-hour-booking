# Faculty Office Hour Booking System — REST API

Node.js + Express + MongoDB backend for faculty to publish office-hour slots
and students to book/cancel appointments.

## Tech Stack
- Node.js + Express
- MongoDB + Mongoose
- JWT authentication (bcryptjs for password hashing)

## Project Structure
```
faculty-appointment-system/
├── config/db.js              # MongoDB connection
├── models/                   # User, Slot, Appointment schemas
├── middleware/auth.js         # JWT verify (protect) + role guard (authorize)
├── controllers/               # Business logic
├── routes/                    # Express routers
├── server.js                  # App entry point
├── package.json
└── .env.example
```

### Design note (MongoDB vs the relational schema in your spec)
Your original spec had separate `Faculty` and `Students` tables. In MongoDB
this is modeled as a single `User` collection with a `role` field
(`student` / `faculty` / `admin`) plus role-specific fields
(`department`, `specialization` for faculty; `semester` for students).
This avoids unnecessary joins/population and is the idiomatic MongoDB way
to do "single-table inheritance."

## Setup
```bash
cd faculty-appointment-system
npm install
cp .env.example .env      # then edit MONGO_URI and JWT_SECRET
npm run dev                # or: npm start
```
Server runs on `http://localhost:5000` by default.

## Database Models

**User**: name, email, password (hashed), role, department, specialization, semester
**Slot**: faculty (ref User), date, startTime, endTime, isBooked
**Appointment**: student (ref User), faculty (ref User), slot (ref Slot), status, reason

Appointment status flow: `pending → approved / rejected → completed`, or `cancelled` at any point before completion.

## API Reference

All protected routes require header: `Authorization: Bearer <token>`

### Auth
| Method | Endpoint | Access | Body |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password, role, department?, specialization?, semester? }` |
| POST | `/api/auth/login` | Public | `{ email, password }` |

Both return `{ user, token }`.

### Faculty — Slot Management
| Method | Endpoint | Access | Body |
|---|---|---|---|
| POST | `/api/faculty/slots` | Faculty | `{ date, startTime, endTime }` |
| GET | `/api/faculty/slots` | Faculty | — (returns own slots) |
| PUT | `/api/faculty/slots/:id` | Faculty | `{ date?, startTime?, endTime? }` |
| DELETE | `/api/faculty/slots/:id` | Faculty | — |

Editing/deleting a slot that's already booked is blocked (400).

### Students — Browsing & Booking
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/api/available-slots?facultyId=&date=` | Any logged-in user | Filters optional; only unbooked slots |
| POST | `/api/book-slot` | Student | `{ slotId, reason? }` — atomic, prevents double-booking |
| PUT | `/api/cancel-booking/:id` | Student/Faculty/Admin | Cancels appointment, frees the slot |
| GET | `/api/my-bookings` | Student | Student's own appointment history |

### Faculty — Managing Appointments
| Method | Endpoint | Access | Body |
|---|---|---|---|
| GET | `/api/faculty/appointments` | Faculty | All appointments for that faculty member |
| PUT | `/api/faculty/appointments/:id/status` | Faculty | `{ status: "approved" \| "rejected" \| "completed" }` |

Rejecting an appointment automatically frees the slot for other students.

## Double-Booking Prevention
`bookSlot` uses `findOneAndUpdate({ _id: slotId, isBooked: false }, { isBooked: true })`
inside a MongoDB transaction — this is an atomic compare-and-swap, so two
students hitting the endpoint at the same instant can't both win the same slot.

## Example Flow (curl)
```bash
# 1. Register a faculty member
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Dr. Rao","email":"rao@college.edu","password":"pass123","role":"faculty","department":"CSE","specialization":"AI"}'

# 2. Faculty logs in -> get token, then adds a slot
curl -X POST http://localhost:5000/api/faculty/slots \
  -H "Authorization: Bearer <FACULTY_TOKEN>" -H "Content-Type: application/json" \
  -d '{"date":"2026-07-13","startTime":"10:00","endTime":"10:30"}'

# 3. Register/login a student, browse available slots
curl http://localhost:5000/api/available-slots \
  -H "Authorization: Bearer <STUDENT_TOKEN>"

# 4. Student books the slot
curl -X POST http://localhost:5000/api/book-slot \
  -H "Authorization: Bearer <STUDENT_TOKEN>" -H "Content-Type: application/json" \
  -d '{"slotId":"<SLOT_ID>","reason":"Discuss project"}'

# 5. Faculty approves it
curl -X PUT http://localhost:5000/api/faculty/appointments/<APPOINTMENT_ID>/status \
  -H "Authorization: Bearer <FACULTY_TOKEN>" -H "Content-Type: application/json" \
  -d '{"status":"approved"}'
```

## Future Enhancements (as per original spec)
- Google Calendar integration
- Email/SMS notifications and reminders
- QR code appointment verification
- Waitlist for fully booked slots
- Admin panel for user/role management
