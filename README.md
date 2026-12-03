# CityPulse — Smart City Intelligence Platform

CityPulse is a full-stack smart city intelligence platform built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB. It unifies real-time weather intelligence, air quality monitoring, interactive OpenStreetMap exploration, multi-city travel planning, city comparison, historical climate analytics, personalized background alerts, and an OpenAI-powered assistant grounded in live telemetry.

---

## Features

- **Dashboard**: Real-time city weather overview, feels-like temperature, humidity, wind speed & direction, pressure, visibility, UV index, sunrise/sunset, hourly & 7-day forecasts, air quality summary, favorite & recent search shortcuts, and last-updated timestamp.
- **Weather Module**: Extended 14-day forecast, recent 5-day history, 12-month climate statistics, precipitation probability & volume, wind/UV forecasts, Recharts visualizations, and °C/°F + Metric/Imperial toggles.
- **Air Quality Module**: Live US AQI & European AQI, PM2.5, PM10, O₃, NO₂, SO₂, CO, UV & dust telemetry, WHO guideline comparison, health recommendations, and 48-hour forecast trends. Clear distinction between live snapshots, forecast values, and unavailable data.
- **Explore Map**: Interactive Leaflet + OpenStreetMap explorer with Nominatim geocoding/reverse-geocoding, browser geolocation (with permission), Overpass API nearby POI discovery across 10 categories (restaurants, hospitals, pharmacies, parks, attractions, hotels, universities, shopping, public transport, ATMs/services), distance calculation, weather & AQI map overlays, direction links, and place bookmarking.
- **Travel Planner**: Multi-city itinerary builder stored in MongoDB with route distances, destination weather forecasts, nearby attractions, and weather-driven packing & activity suggestions.
- **City Comparison**: Side-by-side comparison of 2–5 cities across live weather, forecast, AQI, and 30-day climate history with sorting, AQI filtering, Recharts comparisons, and saved comparison presets.
- **Historical Analytics**: Open-Meteo Historical Archive integration with 3M/6M/1Y temperature, rainfall, and humidity trends, seasonal breakdowns, statistical anomaly detection, PNG chart export, CSV export, and Markdown report download.
- **AI City Assistant**: Backend-only OpenAI integration grounded in live Open-Meteo and Overpass data for the active city and optional comparison city, with persistent conversation history in MongoDB. Gracefully indicates when `OPENAI_API_KEY` is unconfigured while keeping all other modules functional.
- **Personalized Alerts & Notifications**: Threshold & severe weather rules (`temp_above`, `rain_prob_above`, `aqi_above`, `heavy_rainfall`, `severe_weather`) evaluated by background jobs (BullMQ with Redis, or in-process interval fallback), deduplication, in-app notification center, browser notifications, and optional SMTP email delivery.
- **Authentication & User Settings**: JWT authentication, bcrypt password hashing, profile editing, favorite cities, saved places, search history, and unit/theme preferences.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ESM), Tailwind CSS, React Router, Lucide React, Recharts, Leaflet, React Leaflet, Axios |
| **Backend** | Node.js, Express.js (ESM), MongoDB, Mongoose, JWT, bcryptjs, express-validator, express-rate-limit, Helmet, Morgan |
| **Infrastructure & AI** | OpenAI API (server-side), Redis + BullMQ (optional with in-memory fallback), Nodemailer (optional SMTP) |
| **Testing** | Vitest, Supertest, mongodb-memory-server, React Testing Library, jsdom |

---

## Screenshots

> Add screenshots of your running instance under `docs/screenshots/` and reference them here:
> - Dashboard (Light & Dark Mode)
> - Explore Map with Nearby Places & Weather/AQI Overlays
> - Historical Climate Analytics & Comparison Charts
> - AI City Intelligence Assistant & Alerts Center

---

## Project Architecture

```text
CityPulse/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Reusable UI, layout, charts, map components
│   │   ├── context/            # Auth, City, Theme, Toast, Notification contexts
│   │   ├── hooks/              # Debounce, geolocation hooks
│   │   ├── layouts/            # Responsive AppLayout (collapsible sidebar + topnav)
│   │   ├── pages/              # 12 navigation modules + Auth page
│   │   ├── services/           # Axios API client & domain service wrappers
│   │   ├── utils/              # WMO codes, AQI categories, unit formatters, CSV/PNG exports
│   │   └── __tests__/          # Vitest + React Testing Library tests
│   └── vite.config.js
├── server/                     # Express + Mongoose backend
│   ├── src/
│   │   ├── config/             # Environment, MongoDB, Redis, logger
│   │   ├── controllers/        # Thin HTTP controllers
│   │   ├── jobs/               # Alert scheduler + BullMQ worker
│   │   ├── middleware/         # JWT auth, DB check, validation, error handler, rate limits
│   │   ├── models/             # 10 Mongoose schemas with indexes
│   │   ├── routes/             # REST endpoints with express-validator
│   │   ├── services/           # Open-Meteo, Nominatim, Overpass, OpenAI, Cache, Email, Alert evaluator
│   │   ├── utils/              # ApiError, apiResponse, asyncHandler
│   │   ├── app.js              # Express app factory
│   │   └── server.js           # Process entrypoint
│   └── tests/                  # Vitest + Supertest + mongodb-memory-server tests
├── .env.example
├── .gitignore
└── package.json                # npm workspaces root
```

---

## API Integrations

| Service | Purpose | Auth Required |
| --- | --- | --- |
| **Open-Meteo Geocoding** (`geocoding-api.open-meteo.com`) | Worldwide city autocomplete | No |
| **Open-Meteo Forecast** (`api.open-meteo.com/v1/forecast`) | Current weather, hourly & 14-day forecasts, past 5 days | No |
| **Open-Meteo Air Quality** (`air-quality-api.open-meteo.com`) | US/EU AQI, PM2.5, PM10, O₃, NO₂, SO₂, CO, UV, dust | No |
| **Open-Meteo Archive** (`archive-api.open-meteo.com`) | Historical daily climate analytics & anomaly detection | No |
| **OpenStreetMap & Nominatim** | Map tiles, address search, reverse geocoding | No (requires polite `User-Agent`) |
| **Overpass API** | Nearby restaurants, hospitals, parks, attractions, transit, ATMs | No |
| **OpenAI API** | Backend-only AI City Assistant grounded in live telemetry | Yes (`OPENAI_API_KEY`) |

---

## Environment Setup

Copy `.env.example` to `.env` at the repository root (and optionally `client/.env` for Vite):

```bash
cp .env.example .env
cp client/.env.example client/.env
```

### Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `MONGODB_URI` | Local MongoDB or MongoDB Atlas URI | `mongodb://127.0.0.1:27017/citypulse` |
| `JWT_SECRET` | Secret key for signing JWTs (required in production) | Dev fallback |
| `JWT_EXPIRES_IN` | JWT lifetime | `7d` |
| `OPENAI_API_KEY` | OpenAI key (server-side only; optional) | `""` |
| `OPENAI_MODEL` | OpenAI chat model | `gpt-4o-mini` |
| `REDIS_URL` | Redis connection URL (optional; falls back to memory cache) | `""` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional SMTP credentials for email alert delivery | `""` |
| `NOMINATIM_USER_AGENT` | Polite User-Agent sent to Nominatim/Overpass | `CityPulse-SmartCityPlatform/1.0` |
| `ALERT_CHECK_INTERVAL_MINUTES` | Background alert evaluation cadence | `15` |
| `VITE_API_BASE_URL` | Frontend API base URL | `http://localhost:5000/api` |

---

## Installation & Development

### 1. Install dependencies
```bash
npm install
```

### 2. Database setup (MongoDB)
- **Local**: Start MongoDB Community Server on `mongodb://127.0.0.1:27017/citypulse`.
- **MongoDB Atlas**:
  1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
  2. Add a database user and whitelist your server/IP in Network Access.
  3. Paste the `mongodb+srv://...` connection string into `MONGODB_URI` in `.env`.

### 3. Run in development
Starts both the Vite client (`http://localhost:5173`) and Express API (`http://localhost:5000`):
```bash
npm run dev
```

Or run individually:
```bash
npm run dev:client
npm run dev:server
```

---

## Testing

Run all backend and frontend automated tests:
```bash
npm test
```

Run individually:
```bash
npm run test:server
npm run test:client
```

- **Backend tests** use `vitest`, `supertest`, and `mongodb-memory-server` with mocked Open-Meteo responses for deterministic CI execution.
- **Frontend tests** use `vitest`, `@testing-library/react`, and `jsdom`.

---

## Deployment Instructions

### Production Build (Frontend)
```bash
npm run build
```
This outputs static assets to `client/dist/`.

### Deploying Backend on Render
You can deploy automatically using the included [`render.yaml`](render.yaml) Blueprint or manually as a **Web Service**:
1. Connect your GitHub repository in Render (`New +` → `Web Service` or `Blueprint`).
2. Configure the service settings:
   - **Root Directory**: `server`
   - **Build Command**: `npm install --omit=dev`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Add environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your MongoDB Atlas URI>` (ensure MongoDB Atlas Network Access allows `0.0.0.0/0` or Render outbound IPs)
   - `JWT_SECRET=<64-char random secret>`
   - `CLIENT_URL=https://your-vercel-app.vercel.app,https://*.vercel.app`
   - Optional: `OPENAI_API_KEY`, `OPENAI_MODEL=gpt-4o-mini`, `REDIS_URL`, `SMTP_*`
4. Verify your deployed API at `https://<your-render-service>.onrender.com/api/health`.

### Deploying Frontend on Vercel
[`client/vercel.json`](client/vercel.json) is preconfigured with SPA rewrites so React Router routes never 404 on refresh:
1. Import the repository in Vercel (`Add New` → `Project`).
2. Set **Root Directory** to `client` (Framework Preset: `Vite`).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add environment variable in Vercel:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
4. Deploy and copy your Vercel production URL back into `CLIENT_URL` on Render if you didn't use a wildcard.

---

## Future Improvements

- Severe weather push notifications via Web Push VAPID keys
- Multi-day hourly air quality heatmaps on Leaflet canvas layers
- Saved travel itinerary PDF export and calendar `.ics` export
- Public shareable city comparison links
