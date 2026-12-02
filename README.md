# HireTrack — Job Application & Career Tracker

A full-stack starter project for tracking job applications, interviews, offers, rejections, and reminders.

## Stack
- Frontend: React + Vite + React Router + plain CSS
- API: Node.js + Express
- Database: SQLite (stored locally in `server/data/hiretrack.db`)
- Authentication: bcrypt password hashing + JWT
- Tests: Node test runner + Supertest

## Requirements
Install Node.js 20 or newer: https://nodejs.org/

## Run locally
Open two terminals in the project folder.

### 1. Start the API
```bash
cd server
cp .env.example .env
npm install
npm run dev
```
The API runs at http://localhost:4000. SQLite creates its database automatically.

### 2. Start the frontend
```bash
cd client
npm install
npm run dev
```
Open the URL printed by Vite, usually http://localhost:5173.

Create an account on the sign-up screen. Your application records are private to your account.

## Run API tests
```bash
cd server
npm test
```

## Project structure
```text
hiretrack/
  client/
    src/
      components/       Shared navigation and UI components
      pages/            Login, register, dashboard, applications
      api.js            Fetch wrapper that attaches the auth token
      App.jsx           Routes and authentication guard
      main.jsx          React entry point
      styles.css        Responsive styling
    index.html
    package.json
    vite.config.js
  server/
    src/
      app.js             Express app and routes
      db.js              SQLite schema and database initialization
      auth.js            JWT authentication middleware
      validation.js      Request validation helpers
      index.js           Server entry point
    tests/api.test.js    Automated API tests
    .env.example
    package.json
```

## Main features
- Secure registration/login (passwords hashed with bcrypt)
- Private, persistent job application records
- Dashboard metrics and status breakdown
- Kanban-style status columns with status changes
- Add, edit, search, filter, and delete applications
- Company, title, job description, salary, location, job URL, notes
- Interview date, type, notes, and reminders
- CSV export
- Responsive layout
- API integration tests

## Important production notes
This is a learning/portfolio starter, not a production-audited SaaS. Before deploying publicly, use HTTPS, set a strong random JWT secret, add rate limiting and email verification/password reset, review CORS and cookie/token storage, configure backups, and use managed database hosting. The browser stores the JWT in localStorage for simplicity; for a production app, consider secure HttpOnly cookies and CSRF protections.
