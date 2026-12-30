**Live demo:** https://uptime-monitor-ten-jade.vercel.app (API on Render free tier; first request may take ~50 s to wake up)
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

I used Code0 in VS Code as a code reviewer and explainer after building each part. I treated its answers as suggestions: I checked each one against my code and tests, applied what was correct, and noted what I rejected or deferred.

1. **Understanding the incident logic**
   **Task:** Asked Code0 to explain how `recordResult` in `scheduler.js` opens and closes incidents.
   **How it helped:** It walked through the up→down and down→up transitions, the open-incident lookup and the duration calculation.
   **What I verified myself:** I ran my own API test by setting a monitor's expected status to 404 and back to 200, and saw one incident open and close with `durationMs`.
   **Outcome:** Its explanation matched the observed behaviour. No code change.

2. **Security review of auth**
   **Task:** Asked Code0 to review `authController.js` for security issues.
   **How it helped:** It flagged an unvalidated `JWT_SECRET`, no rate limiting on login/register, email enumeration through the 409 on register, and no token revocation.
   **What I verified myself:** I checked each finding against the code. The missing rate limit and JWT_SECRET check are accurate. The 409 trade-off is deliberate (clear UX), so I kept it.
   **Outcome:** FILL: say what you changed (e.g. "added a startup check for JWT_SECRET") or that you listed the rest under known limitations.

3. **Behavior-preserving refactor ideas for `monitorController.js`**
   **Task:** Asked for improvements without changing behavior.
   **How it helped:** Suggested clearer `uptimePercent` handling, avoiding `reverse()` on the result array, and capping search length.
   **What I verified myself:** I compared each suggestion with my tests. One suggestion used a status value `pending`, which doesn't exist in my model (`unknown`), so I rejected it.
   **Outcome:** FILL: which ones you applied, if any, and that tests still pass.

4. **Missing edge cases in incident tests**
   **Task:** Asked what edge cases my incident tests don't cover.
   **How it helped:** It listed a closed-then-reopened cycle, up with no open incident, and concurrent calls creating duplicate incidents.
   **What I verified myself:** I confirmed the concurrent case is a real gap, since `findOne` then `create` isn't atomic.
   **Outcome:** FILL: e.g. "added a reopen test" or "documented the race condition as a known limitation".

5. **Index review**
   **Task:** Asked whether my Mongoose indexes support the stats aggregation.
   **How it helped:** It confirmed `{monitor, checkedAt}` and `{monitor, startedAt}` cover the stats queries and found that the open-incident lookup was not indexed.
   **What I verified myself:** I checked the queries and the schema myself.
   **Outcome:** Added `{ monitor: 1, resolvedAt: 1 }` to the Incident schema; tests still pass.

## Known limitations
- The scheduler runs inside the API process, so running multiple instances would duplicate checks
- The dashboard refreshes by 30-second polling, not websockets
- No email/Slack alerts yet
- Checks use HTTP GET only
- Tests that create monitors need internet access for DNS resolution
- The JWT is stored in localStorage (simple, but exposed to XSS)
- No rate limiting on auth endpoints, and no JWT revocation
- Concurrent checks on the same monitor could open duplicate incidents (non-atomic lookup then create)      