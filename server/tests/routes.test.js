import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import * as dbConfig from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { UserSettings } from '../src/models/UserSettings.js';
import { FavoriteCity } from '../src/models/FavoriteCity.js';
import { Trip } from '../src/models/Trip.js';
import { Alert } from '../src/models/Alert.js';
import { Notification } from '../src/models/Notification.js';
import { openMeteoService } from '../src/services/openMeteoService.js';

const app = createApp();

describe('CityPulse API Routes, Auth & Validation Tests', () => {
  const userId = new mongoose.Types.ObjectId();
  let authToken;

  beforeEach(async () => {
    vi.restoreAllMocks();
    vi.spyOn(dbConfig, 'isDbConnected').mockReturnValue(true);
    vi.spyOn(dbConfig, 'getDbStatus').mockReturnValue({ connected: true, readyState: 1 });

    const passwordHash = await bcrypt.hash('StrongPassword123', 10);
    const fakeUser = new User({
      _id: userId,
      name: 'Ada Lovelace',
      email: 'ada@citypulse.dev',
      passwordHash,
    });

    vi.spyOn(User, 'findById').mockResolvedValue(fakeUser);
    authToken = jwt.sign({ sub: userId.toString() }, env.jwtSecret, { expiresIn: '1h' });
  });

  it('GET /api/health returns service health payload', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database.connected).toBe(true);
  });

  it('POST /api/auth/register validates input, rejects duplicates, and returns JWT without passwordHash', async () => {
    const invalid = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'bad',
      password: '123',
    });
    expect(invalid.status).toBe(400);

    vi.spyOn(User, 'findOne').mockResolvedValueOnce({ _id: userId });
    const duplicate = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@citypulse.dev',
      password: 'StrongPassword123',
    });
    expect(duplicate.status).toBe(409);

    vi.spyOn(User, 'findOne').mockResolvedValueOnce(null);
    vi.spyOn(User, 'create').mockImplementationOnce(async (doc) =>
      new User({ _id: userId, ...doc })
    );
    vi.spyOn(UserSettings, 'create').mockResolvedValueOnce({ userId, tempUnit: 'C' });

    const created = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@citypulse.dev',
      password: 'StrongPassword123',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.token).toBeTruthy();
    expect(created.body.data.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/login rejects wrong password and accepts valid credentials', async () => {
    const passwordHash = await bcrypt.hash('CorrectPass123', 10);
    const userWithHash = new User({
      _id: userId,
      name: 'Ada Lovelace',
      email: 'ada@citypulse.dev',
      passwordHash,
    });

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(userWithHash),
    });
    vi.spyOn(UserSettings, 'findOne').mockResolvedValue({ userId, tempUnit: 'C' });

    const bad = await request(app).post('/api/auth/login').send({
      email: 'ada@citypulse.dev',
      password: 'WrongPassword',
    });
    expect(bad.status).toBe(401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'ada@citypulse.dev',
      password: 'CorrectPass123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();
  });

  it('enforces JWT authentication on protected routes', async () => {
    const unauth = await request(app).get('/api/user/favorites');
    expect(unauth.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('ada@citypulse.dev');
  });

  it('validates weather query params and returns Open-Meteo forecast', async () => {
    const badCoord = await request(app).get('/api/weather/forecast?lat=999&lon=0');
    expect(badCoord.status).toBe(400);

    vi.spyOn(openMeteoService, 'getWeatherForecast').mockResolvedValueOnce({
      current: { temperature_2m: 18.5, weather_code: 1 },
      daily: { time: ['2026-12-03'] },
    });

    const ok = await request(app).get('/api/weather/forecast?lat=51.5074&lon=-0.1278');
    expect(ok.status).toBe(200);
    expect(ok.body.data.current.temperature_2m).toBe(18.5);
  });

  it('validates Favorites, Trips, and Comparisons payloads', async () => {
    const badCmp = await request(app)
      .post('/api/comparisons')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Too Small', cities: [{ name: 'London', latitude: 51.5, longitude: -0.1 }] });
    expect(badCmp.status).toBe(400);

    vi.spyOn(FavoriteCity, 'findOne').mockResolvedValueOnce(null);
    vi.spyOn(FavoriteCity, 'create').mockImplementationOnce(async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));

    const fav = await request(app)
      .post('/api/user/favorites')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 });
    expect(fav.status).toBe(201);
    expect(fav.body.data.name).toBe('Tokyo');

    vi.spyOn(Trip, 'create').mockImplementationOnce(async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));

    const trip = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Japan Trip',
        startDate: '2026-06-01',
        endDate: '2026-06-07',
        destinations: [{ name: 'Tokyo', latitude: 35.6762, longitude: 139.6503 }],
      });
    expect(trip.status).toBe(201);
    expect(trip.body.data.title).toBe('Japan Trip');
  });

  it('evaluates alerts without generating duplicate notifications', async () => {
    const alertId = new mongoose.Types.ObjectId();
    const alertDoc = {
      _id: alertId,
      userId,
      city: { name: 'London', country: 'UK', latitude: 51.5074, longitude: -0.1278 },
      ruleType: 'temp_above',
      threshold: 25,
      enabled: true,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(Alert, 'find').mockResolvedValue([alertDoc]);
    vi.spyOn(openMeteoService, 'getWeatherForecast').mockResolvedValue({
      current: { temperature_2m: 31, weather_code: 0 },
      daily: { time: [new Date().toISOString().slice(0, 10)], precipitation_probability_max: [10], precipitation_sum: [0] },
    });
    vi.spyOn(openMeteoService, 'getAirQuality').mockResolvedValue({ current: { us_aqi: 40 } });
    vi.spyOn(UserSettings, 'findOne').mockResolvedValue({ userId, emailNotifications: false });

    // First evaluation: no existing notification -> creates 1
    vi.spyOn(Notification, 'findOne').mockResolvedValueOnce(null);
    const createNotifSpy = vi.spyOn(Notification, 'create').mockResolvedValueOnce({ _id: new mongoose.Types.ObjectId() });

    const first = await request(app)
      .post('/api/alerts/evaluate')
      .set('Authorization', `Bearer ${authToken}`);
    expect(first.status).toBe(200);
    expect(first.body.data.triggeredCount).toBe(1);
    expect(createNotifSpy).toHaveBeenCalledTimes(1);

    // Second evaluation: existing dedupeKey found -> 0 new triggers
    vi.spyOn(Notification, 'findOne').mockResolvedValueOnce({ _id: new mongoose.Types.ObjectId() });
    const second = await request(app)
      .post('/api/alerts/evaluate')
      .set('Authorization', `Bearer ${authToken}`);
    expect(second.status).toBe(200);
    expect(second.body.data.triggeredCount).toBe(0);
  });

  it('reports OpenAI configuration status and handles missing API key cleanly', async () => {
    const statusRes = await request(app).get('/api/ai/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.configured).toBe(false);

    const chatRes = await request(app).post('/api/ai/chat').send({
      message: 'Will it rain tomorrow?',
      city: { name: 'London', latitude: 51.5074, longitude: -0.1278 },
    });
    expect(chatRes.status).toBe(503);
    expect(chatRes.body.message).toMatch(/OPENAI_API_KEY/i);
  });
});
