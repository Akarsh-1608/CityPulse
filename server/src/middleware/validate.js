import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export function validate(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formatted = result.array().map((e) => ({
      field: e.path || e.param,
      message: e.msg,
    }));
    return next(new ApiError(400, formatted[0]?.message || 'Validation failed', formatted));
  }
  return next();
}
