import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export function requireDb(_req, _res, next) {
  if (!isDbConnected()) {
    return next(
      new ApiError(
        503,
        'Database is not connected. Verify MONGODB_URI is configured and MongoDB is running.'
      )
    );
  }
  return next();
}

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required');
    }

    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, env.jwtSecret);

    if (!isDbConnected()) {
      throw new ApiError(503, 'Database unavailable');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'Invalid or expired session');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) return next(err);
    return next(new ApiError(401, 'Invalid or expired authentication token'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, env.jwtSecret);
    if (isDbConnected()) {
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  return next();
}
