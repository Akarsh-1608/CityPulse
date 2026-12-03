# CityPulse Architecture Map (`ARCH_MAP.md`)

## Project Overview
CityPulse — Smart City Intelligence Platform. Monorepo with `client/` (React + Vite + JavaScript + Tailwind CSS + Recharts + Leaflet) and `server/` (Node.js + Express ESM + MongoDB/Mongoose + JWT + OpenAI + optional Redis/BullMQ).

## Current State
- Initialized root monorepo `package.json`, `.gitignore`, and `.env.example`.
- Completed full-stack CityPulse implementation across `client/` (React, Vite, Tailwind, Recharts, Leaflet, 12 functional modules) and `server/` (Express ESM, 10 Mongoose models, JWT auth, Open-Meteo/Nominatim/Overpass/OpenAI integrations, alert scheduler, Redis/memory cache).
- Verified production Vite build, 15 backend Vitest/Supertest tests, 4 frontend Vitest/RTL tests, and documented setup/deployment in `README.md`.
- Added explicit `try/catch` error mapping in `server/src/services/openaiService.js` to translate OpenAI SDK 401/429/upstream errors into clean `ApiError` responses.
- Enhanced mobile and tablet responsiveness across `AppLayout.jsx`, `TopNav.jsx`, `MobileNav.jsx`, `NotificationDropdown.jsx`, `ToastContainer.jsx`, `CityMap.jsx`, and page views (`ExploreMapPage`, `AIAssistantPage`, `ComparisonPage`, `AnalyticsPage`, `SettingsPage`, `WeatherPage`, `AirQualityPage`, `DashboardPage`), adding a mobile quick-navigation bar, full-width mobile search row, sticky table columns, and fluid controls.
- Added `render.yaml` and `client/vercel.json` deployment configurations, tightened production CORS origin pattern matching with `GET /` root status in `server/src/app.js`, and increased Axios timeout to 35s for Render cold starts.
- Added `"build": "node --check src/server.js"` script to `server/package.json` so Render's default `npm run build` step passes without error.
- Pinned Node `22.x` in `package.json` and `client/package.json`, and updated `client/vercel.json` `installCommand` to bypass the Windows-generated `package-lock.json` on Vercel so Linux Rollup/esbuild native packages install cleanly.
