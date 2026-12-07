# Domestic-Gap — On-Demand Home Services Marketplace

React · Node/Express · MongoDB · Socket.IO · Tailwind CSS · Framer Motion · Leaflet maps (OpenStreetMap/CARTO tiles, or Mapbox via token)

## Quick start

Requirements: Node 18+ and a MongoDB instance (local, `docker compose up -d`, or MongoDB Atlas).

```bash
npm run install:all          # installs root, server and client dependencies
# edit server/.env if your MongoDB isn't at mongodb://127.0.0.1:27017
npm run dev                  # API on :5000, web app on http://localhost:5173
```

On first start with an empty database the API seeds services, demo professionals and sample bookings automatically
(`npm run seed` wipes and re-seeds).

| Role | Email | Password |
|---|---|---|
| Customer | customer@demo.com | Password@123 |
| Professional | provider@demo.com | Password@123 |
| Admin | admin@domesticgap.com | Admin@123 |

### Production (single port)
```bash
npm run build     # builds client/dist
npm start         # Express serves the API, Socket.IO and the built React app on :5000
```

### Deploy to Render
1. Create a MongoDB Atlas database and copy its connection URI.
2. In Render, choose **New → Blueprint** and connect this repository.
3. When prompted, provide `MONGO_URI`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD`. Render generates `JWT_SECRET`.

The Blueprint builds the React client and serves it with the API and Socket.IO from one Render web service. It disables demo accounts for production and seeds an admin account using the credentials you provide.

## Try the live tracking (2 browser windows)
1. Window A: log in as **customer@demo.com** → *Book a Service* → pick **Electrician** → location → time → choose **Rahul Sharma** → confirm.
2. Window B (private window): log in as **provider@demo.com** → *Incoming booking requests* → **Accept**.
3. Window B: open the job → **Start trip**, then **Simulate drive** (or **Share GPS** on a phone).
4. Window A: the marker moves live on the map, ETA/distance update, the timeline advances. Continue with *I've arrived → Start service → Mark completed*, then rate the service as the customer.
5. Log in as admin to see stats, verify the pending provider (Rohan Das), manage users, bookings and categories.

## Configuration
`server/.env` — `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, optional SMTP (password-reset email; without SMTP the reset link is shown on screen in development), `PLATFORM_COMMISSION`.
`client/.env` (copy `.env.example`) — `VITE_MAPBOX_TOKEN` (switches the map to Mapbox), `VITE_API_URL` (when API is on another origin), `VITE_GEOCODER_URL`, default map centre.

## What's included
- **Landing page**: navbar, hero with search, popular services, how it works, why choose us, stats, testimonials, CTA banners, footer.
- **Auth**: login, register (customer / professional), forgot + reset password, JWT, role-based protected routes (customer / provider / admin).
- **Customer**: dashboard (active booking with live map, nearby workers, upcoming, history, notifications), 5-step booking flow, tracking page, booking history, profile (photo upload, saved addresses, reviews, settings, password).
- **Provider**: online/offline toggle, incoming requests accept/reject, active jobs with status progression, live GPS sharing or drive simulator, earnings charts, history, profile.
- **Admin**: totals, revenue, analytics charts, provider verification, user management (suspend/delete), booking management, category CRUD.
- **Real time (Socket.IO)**: JWT-authenticated sockets, per-booking rooms, live location + ETA, booking status updates, instant notifications.

## Structure
```
server/src  models/ routes/ middleware/ utils/ socket.js seed.js index.js
client/src  components/{ui,layout,map} context/ lib/ pages/{auth,customer,provider,admin}
```
