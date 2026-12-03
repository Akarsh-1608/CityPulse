import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../src/models/User.js';
import { Trip } from '../src/models/Trip.js';
import { CityComparison } from '../src/models/CityComparison.js';
import { Alert } from '../src/models/Alert.js';
import { UserSettings } from '../src/models/UserSettings.js';

describe('Mongoose Model Schemas & Validation', () => {
  it('User strips passwordHash in toJSON and verifies bcrypt passwords', async () => {
    const hash = await bcrypt.hash('Secret123!', 10);
    const user = new User({
      name: 'Ada Lovelace',
      email: 'ADA@CityPulse.DEV',
      passwordHash: hash,
    });

    await user.validate();
    expect(user.email).toBe('ada@citypulse.dev');
    expect(await user.comparePassword('Secret123!')).toBe(true);
    expect(await user.comparePassword('WrongPass')).toBe(false);

    const json = user.toJSON();
    expect(json.passwordHash).toBeUndefined();
    expect(json.name).toBe('Ada Lovelace');
  });

  it('Trip requires at least one destination', async () => {
    const trip = new Trip({
      userId: new mongoose.Types.ObjectId(),
      title: 'Empty Trip',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-05'),
      destinations: [],
    });

    await expect(trip.validate()).rejects.toThrow(/At least one destination/);
  });

  it('CityComparison enforces 2 to 5 cities', async () => {
    const single = new CityComparison({
      userId: new mongoose.Types.ObjectId(),
      name: 'One City',
      cities: [{ name: 'London', latitude: 51.5, longitude: -0.1 }],
    });
    await expect(single.validate()).rejects.toThrow(/2 to 5 cities/);

    const valid = new CityComparison({
      userId: new mongoose.Types.ObjectId(),
      name: 'Two Cities',
      cities: [
        { name: 'London', latitude: 51.5, longitude: -0.1 },
        { name: 'Tokyo', latitude: 35.6, longitude: 139.6 },
      ],
    });
    await expect(valid.validate()).resolves.toBeUndefined();
  });

  it('Alert validates allowed ruleType enums', async () => {
    const badAlert = new Alert({
      userId: new mongoose.Types.ObjectId(),
      city: { name: 'Paris', latitude: 48.85, longitude: 2.35 },
      ruleType: 'invalid_rule',
    });
    await expect(badAlert.validate()).rejects.toThrow();
  });

  it('UserSettings applies safe defaults', () => {
    const settings = new UserSettings({ userId: new mongoose.Types.ObjectId() });
    expect(settings.tempUnit).toBe('C');
    expect(settings.unitSystem).toBe('metric');
    expect(settings.theme).toBe('light');
  });
});
