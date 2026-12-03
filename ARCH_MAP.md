# CityPulse Architecture Map (`ARCH_MAP.md`)

## Project Overview
CityPulse — Smart City Intelligence Platform. Monorepo with `client/` (React + Vite + JavaScript + Tailwind CSS + Recharts + Leaflet) and `server/` (Node.js + Express ESM + MongoDB/Mongoose + JWT + OpenAI + optional Redis/BullMQ).

## Current State
- Initialized root monorepo `package.json`, `.gitignore`, and `.env.example`.
- Completed full-stack CityPulse implementation across `client/` (React, Vite, Tailwind, Recharts, Leaflet, 12 functional modules) and `server/` (Express ESM, 10 Mongoose models, JWT auth, Open-Meteo/Nominatim/Overpass/OpenAI integrations, alert scheduler, Redis/memory cache).
- Verified production Vite build, 15 backend Vitest/Supertest tests, 4 frontend Vitest/RTL tests, and documented setup/deployment in `README.md`.
- Added explicit `try/catch` error mapping in `server/src/services/openaiService.js` to translate OpenAI SDK 401/429/upstream errors into clean `ApiError` responses.
