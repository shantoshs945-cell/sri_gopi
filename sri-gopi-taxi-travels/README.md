# Sri Gopi Taxi Travels — Full-Stack Booking Website

A complete, mobile-friendly, bilingual (**English + Telugu**) taxi booking website and **Admin Dispatch Dashboard** powered by a real **SQLite3 database** and Python backend (zero external package installation required).

## Quick Start

1. Double-click **`start.bat`** (Windows), OR run:
   ```bash
   python server.py
   ```
2. Open in your browser:
   - **Public Website:** `http://localhost:8000`
   - **Admin Dashboard:** `http://localhost:8000/admin`

## Default Admin Login
- **Username:** `admin`
- **Password:** `Gopi@2026`
> Change the password immediately under **Admin → Settings → Change Admin Password**.

## Client Requirements Included
1. **Branding:** Sri Gopi Taxi Travels (Rajanagaram, AP • `98496 65410` • `srigopitaxitravels@gmail.com`)
2. **Service Coverage:** Entire Andhra Pradesh (26 districts, Rajanagaram HQ, interactive Google Maps hub selector)
3. **Services:** Local, Outstation, One Way, Round Trip, Airport Pickup & Drop, Corporate Taxi
4. **Vehicle Categories:** Sedan, SUV, Innova, Ertiga, Tempo Traveller, Mini Bus
5. **Direct Booking Form:** Pickup, Drop, Date, Time, Trip Type, Vehicle Category, Mobile Number, Name, Passengers + live fare estimate
6. **WhatsApp & Click-to-Call:** Header, trust strip, fleet cards, confirmation modal, floating WhatsApp button & mobile sticky bottom bar
7. **Unique Booking ID:** Auto-generated per booking (`SGT-YYMMDD-XXXX`), stored in SQLite & trackable live on the website
8. **Admin Dashboard:** Search, filter by status/vehicle/date, KPI summary, manual booking entry, CSV export, live tariff editing, review moderation
9. **Attached Car Owners & Drivers:** Full CRUD + assign directly to any booking + one-click WhatsApp dispatch to customer & driver
10. **Booking Statuses:** `New`, `Pending`, `Confirmed`, `Completed`, `Cancelled`
11. **Google Maps & SEO:** Embedded Google Maps (per-city switching + route directions in Admin), meta/OG tags, `robots.txt`, `sitemap.xml`, and JSON-LD (`TaxiService` + `FAQPage`)
12. **Mobile-Friendly & Telugu + English:** Instant `EN / తెలుగు` switcher persisted in browser storage + responsive layout for phone, tablet & desktop

## Project Structure
- `server.py` — HTTP server + SQLite3 REST API + PBKDF2 admin auth + CSV export
- `data/sri_gopi_taxi.db` — SQLite database (auto-created with sample AP data on first run)
- `public/index.html` — Public bilingual booking website
- `public/admin.html` — Admin dashboard
- `public/css/styles.css`, `public/css/admin.css` — Styling matching client mockup colors & typography
- `public/js/i18n.js`, `public/js/app.js`, `public/js/admin.js` — Client logic & bilingual dictionary
- `public/robots.txt`, `public/sitemap.xml` — SEO files
- `public/images/` — Hero banner, 6 studio vehicle images, customer portrait
