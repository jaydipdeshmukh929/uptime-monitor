# Uptime Monitor

A full-stack MERN app that watches websites and APIs. Users add URLs, the server checks them automatically, records outages as incidents, and a dashboard shows status, uptime % and response times.

**Problem it solves:** small teams often learn their site is down from customers. This app detects and logs outages automatically.

## Features
- Register / login with JWT, bcrypt password hashing
- Monitor CRUD (name, URL, interval 1-60 min, expected status code, pause/resume)
- Background scheduler checks due monitors every minute
- Automatic incidents: opens on up→down, closes on down→up with duration
- Stats: uptime % and average response time (MongoDB aggregation)
- Response-time chart, incident history, search and status filter
- SSRF protection: localhost and private/internal IPs are blocked, and redirects are re-validated on each hop
- Central error handling and request validation

## Tech stack
MongoDB (Atlas) · Express.js · React (Vite) · Node.js · Mongoose · JWT · express-validator · node-cron · axios · Recharts · Jest + Supertest

## Architecture
```
Browser (React) → /api (Vite proxy) → Express → Mongoose → MongoDB
                                         ↑
                              node-cron scheduler (every minute)
```
```
server/src: config, models, controllers, routes, middleware, services (checker, scheduler), utils
client/src: api, context, components, pages
```
Collections: User, Monitor, Check (TTL index: auto-deleted after 30 days), Incident.

## Setup
Requirements: Node 18+, a MongoDB Atlas cluster (or local MongoDB).

```bash
git clone https://github.com/jaydipdeshmukh929/uptime-monitor.git
cd uptime-monitor/server
npm install
cp .env.example .env     # Windows: copy .env.example .env, then fill in values
cd ../client
npm install
```

## Run
Two terminals:
```bash
cd server && npm run dev   # API on http://localhost:5000
cd client && npm run dev   # App on http://localhost:5173
```
Open http://localhost:5173, register, and add a monitor (e.g. `https://example.com`, interval 1).

## Tests
```bash
cd server && npm test
```
Covers auth, monitor CRUD, ownership isolation, mass-assignment protection, SSRF blocking, incident open/close logic and private-IP detection. Tests use a separate `uptime-monitor-test` database.

## Screenshots
![Detail](docs/screenshots/login.png)
![Dashboard](docs/screenshots/dashboard.png)
![Detail](docs/screenshots/detail.png)

## AI development experience (Code0)
FILL: 2-3 sentences on how you used Code0 overall.

1. **Task:** FILL (what you asked)
   **How it helped:** FILL
   **What I verified myself:** FILL (e.g. ran tests, tried endpoint)
   **Outcome:** FILL
2. **Task:** FILL ...
3. **Task:** FILL ...

## Known limitations
- The scheduler runs inside the API process, so running multiple instances would duplicate checks
- The dashboard refreshes by 30-second polling, not websockets
- No email/Slack alerts yet
- Checks use HTTP GET only
- Tests that create monitors need internet access for DNS resolution
- The JWT is stored in localStorage (simple, but exposed to XSS)