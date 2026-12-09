# Meet on Track — v2

**Designed & developed by Anurag Raghuwanshi** · [LinkedIn](https://www.linkedin.com/in/anurag-raghuwanshi-dev)

A full-stack railway meet-point calculator for two people travelling on different trains: route checker, Marey time-distance diagram, shared meetup rooms — and, in v2, live GPS delays, a feasibility score, smart alerts, a journey planner and an installable app.

## What is new in v2

| Feature | Where |
|---|---|
| **Feasibility score** — Comfortable / Tight / Wave only / Not possible, with reasons and a fallback station | `src/services/meetEngine.js` (`assessFeasibility`) |
| **Distance gap** — distance between the two trains over time, shown as a chart | `buildGapSeries` + `public/features.js` |
| **Smart alerts** — meeting reminders and "wave" alerts before trains cross; browser notifications, calendar (.ics) and WhatsApp share | `buildAlerts` + `public/features.js` |
| **Reverse planning** — which train should I take to meet my friend's train? | `POST /api/planner/reverse` (`src/services/planner.js`) |
| **Pickup / station-visitor mode** — when to leave home, halt length, platform | `GET /api/planner/pickup` |
| **Live GPS tracking** — a phone's GPS gives the train's delay and the plan is recalculated for both travellers | `POST /api/meetups/:id/location` (`src/services/liveTracker.js`) |
| **Live room updates** — Server-Sent Events push changes to everyone in a room (no extra npm package) | `GET /api/meetups/:id/stream` (`src/services/liveHub.js`) |
| **Quick messages** in the meetup room | `public/index.html`, `public/features.js` |
| **Live Train Status** — live status of any single train: position between stations, delay, speed, every station with scheduled and expected times | `GET /api/trains/:number/live` (`src/services/trainStatus.js`), page `/track` |
| **Share my journey** — a traveller shares a link; whoever is picking them up follows the train live, picks the station and sees when to leave home | `/api/trips` (`src/routes/trips.js`), page `/trip/:id` |
| **PWA** — installable, works offline with the last saved plan | `public/manifest.json`, `public/sw.js` |
| **New design** — aurora background, perspective grid, moving trains, glass cards | `public/styles.css` |

New database tables: `live_positions` (meetup, person A/B, lat, lng, accuracy, delay, time) and `trips` (shared single-train journeys: traveller, train, run date, delay, pickup station, last GPS position).

## Running locally

```bash
npm install
npm start
```

Open `http://localhost:3456` in your browser.

| Page | Address |
|---|---|
| Home (for everyday travellers, English / Hindi) | `/` |
| Journey details (meeting point, map, planner, trains, meetups) | `/details` |
| Shared meetup room with live tracking | `/meetup/:id` |
| Live Train Status (one train) | `/track?train=12951` |
| Shared journey a friend can track | `/trip/:id` |

Train photos are from Unsplash (Unsplash License): Yash Bhardwaj, Ziaur Rehman, Gaurav Sharma, Shivansh Singh, Dhruv Bhatt and Adhirej J R Nair.

**Demo mode:** open or save a meetup room, expand *Demo mode (no train needed)*, pick a station and "minutes late", and press *Send demo position*. The room recalculates the meeting point as if the phone were on the train.

**Shared journey:** on `/track`, choose a train and press *I'm on this train — share my journey*. Send the link to the person picking you up. On the train, press *Share my live location* (needs an https address on phones), or use *Demo mode* to place the train at a station.

### Trip API

| Method | Address | What it does |
|---|---|---|
| GET | `/api/trains/:number/live?date=&delay=&at=` | Live status of one train |
| POST | `/api/trips` | Start sharing a journey |
| GET | `/api/trips/:id` | Current state of a shared journey |
| POST | `/api/trips/:id/location` | Traveller's phone sends its GPS position |
| PATCH | `/api/trips/:id/pickup` | Choose the pickup station |
| GET | `/api/trips/:id/stream` | Live updates (Server-Sent Events) |
| DELETE | `/api/trips/:id` | Stop sharing |

## Travel helpers (Live Train Status page)

| Feature | What it does |
|---|---|
| **Station alarm** | Rings (sound + vibration + notification) before your station and moves with the train's delay. A traveller who shares the journey gets it **automatically**, 15 min before the station they get down at (or the last station); they can change the station and time, or turn it off. Keeps the screen awake while set. |
| **Leave-home alarm** | For the person coming to the station: turns on **automatically** once a pickup station is chosen (a shared link already chooses the traveller's station). The phone rings when it is time to leave home, and the time moves with the train's delay and the travel time entered. Also reminds about delay changes and "train arrives in 15 min". Can be turned off with one tap. |
| **Family sharing** | Everyone who opens a shared journey can add their name and station; the traveller and others see who is coming where and when they leave home. API: `POST /api/trips/:id/watchers`, `DELETE /api/trips/:id/watchers/:watcherId`. |
| **Offline** | Each train you open is saved on the phone. With no network (common on trains) the position is worked out on the phone from the saved timetable. |
| **Station details** | Tap a station: platform, times, halt, directions (Google Maps), food on train (IRCTC e-Catering), railway helpline 139. |
| **Book on IRCTC** | Opens the official IRCTC site and copies the train number. The app does not sell tickets — only IRCTC and its authorised partners may do that. |

## All-India train data

The app ships with 24 hand-checked trains. To load all of India (about 5,190 trains, 8,995 stations and 391,000 stops):

1. Put `stations.json`, `trains.json` and `schedules.json` from [datameet/railways](https://github.com/datameet/railways) (CC0 licence) in `data/raw/datameet/`.
2. Run `npm run import:india` (about 5 seconds), then restart the server.

These raw files (about 95 MB) and the database are not stored in this repository (see `.gitignore`); the database is created and seeded when the server starts.

The import never changes stations or trains that are already in the database, so the hand-checked trains keep their timings. The datameet data was collected in 2016: some timings may be old, newer trains are missing, and it has no running days or platform numbers (the app shows "check IRCTC" and "platform not known" for these).

**Station to station:** on the home page choose *Station to station*, pick two stations (type a name or code), and press *Find trains*.

## Putting it online (Render)

The repository is ready for [Render](https://render.com): `render.yaml` describes the service.

1. Sign in to Render with GitHub, then **New + → Blueprint**, choose this repository and press **Apply**.
2. Render runs `npm ci --omit=dev` and starts `node server.js` with `NODE_ENV=production`. The site gets an address such as `https://meet-on-track.onrender.com` with HTTPS (phones need HTTPS for GPS sharing and alarms).
3. On the first start the server unpacks `data/timetable.sqlite.gz` (all 5,190 trains, 8,995 stations and about 391,000 stops, no user data), so nothing else has to be uploaded.
4. **Free plan:** the server sleeps after 15 minutes without visitors, and shared journeys are lost on a restart. For real users use the **starter** plan with a disk (see the comments in `render.yaml`) and set `MEET_ON_TRACK_DB=/var/data/meet-on-track.sqlite`.
5. **Own domain (optional):** in Render, *Settings → Custom Domains*, add the domain and copy the DNS record Render shows into the domain seller's DNS settings.

What is different on the public site:

| Setting | What it does |
|---|---|
| `ADMIN_KEY` | Password for admin tools (add a train, change a train's delay). Render creates a random one. Open `/details?admin=<key>` once on your own device to see the tools. Without the key these requests get *403*. |
| Write limits | Each visitor may create journeys, meetups and messages up to 120 times per 10 minutes (GPS updates: 600). Reading is not limited. |
| Old data | Shared journeys are removed 4 days after they are made, meetup rooms after 30 days (checked every hour). |
| Privacy page | `/privacy` explains what is collected and for how long (English and Hindi), linked from every page. |
| Demo mode | Shown only on this computer (`localhost`) or with `?demo` in the address. |

After changing the timetable (`npm run import:india`), run `npm run build:timetable` to refresh `data/timetable.sqlite.gz`.

## Running tests

```bash
npm test
```

43 tests: 6 API, 5 meet-engine, 9 v2 feature, 8 live-status / shared-journey, 3 station-to-station, 2 family-sharing / offline, 3 regression tests for bugs found by the test-case run (wrong date, same train, bad requests) and 7 hosting tests (admin key, write limits, shipped timetable, removal of old data, privacy page).

## Not included yet

- PostgreSQL (still SQLite; the service layer keeps the swap simple)
- Phone OTP login and server push notifications (Firebase needs a project and keys)
- Android app packaging (Capacitor)
- Official live running status (needs a licensed data provider; positions come from the timetable and travellers' GPS)
- Hosting on a public https address (needed for GPS sharing and notifications on every phone)
