import { Alert } from '../models/Alert.js';
import { Notification } from '../models/Notification.js';
import { alertEvaluatorService } from '../services/alertEvaluatorService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const listAlerts = asyncHandler(async (req, res) => {
  const alerts = await Alert.find({ userId: req.user._id }).sort({ createdAt: -1 });
  sendSuccess(res, alerts);
});

export const createAlert = asyncHandler(async (req, res) => {
  const { city, ruleType, threshold, enabled = true } = req.body;
  const created = await Alert.create({
    userId: req.user._id,
    city,
    ruleType,
    threshold: Number(threshold) || 0,
    enabled: Boolean(enabled),
  });
  sendSuccess(res, created, 'Alert rule created', 201);
});

export const updateAlert = asyncHandler(async (req, res) => {
  const { city, ruleType, threshold, enabled } = req.body;
  const updated = await Alert.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    {
      $set: {
        ...(city !== undefined ? { city } : {}),
        ...(ruleType !== undefined ? { ruleType } : {}),
        ...(threshold !== undefined ? { threshold: Number(threshold) } : {}),
        ...(enabled !== undefined ? { enabled: Boolean(enabled) } : {}),
      },
    },
    { new: true, runValidators: true }
  );
  if (!updated) throw new ApiError(404, 'Alert rule not found');
  sendSuccess(res, updated, 'Alert updated');
});

export const deleteAlert = asyncHandler(async (req, res) => {
  const deleted = await Alert.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) throw new ApiError(404, 'Alert rule not found');
  sendSuccess(res, { id: req.params.id }, 'Alert deleted');
});

export const evaluateMyAlerts = asyncHandler(async (req, res) => {
  const result = await alertEvaluatorService.evaluateAlertsForQuery({
    userId: req.user._id,
    enabled: true,
  });
  sendSuccess(res, result, 'Alerts evaluated');
});

export const listNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  sendSuccess(res, notifications);
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const updated = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { read: true } },
    { new: true }
  );
  if (!updated) throw new ApiError(404, 'Notification not found');
  sendSuccess(res, updated);
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, read: false }, { $set: { read: true } });
  sendSuccess(res, { updated: true }, 'All notifications marked read');
});
