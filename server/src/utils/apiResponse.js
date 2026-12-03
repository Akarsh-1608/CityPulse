export function sendSuccess(res, data, message = 'OK', statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) payload.meta = meta;
  return res.status(statusCode).json(payload);
}
