import axios from 'axios';
import { ApiError } from '../utils/ApiError.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function requestWithRetry(config, { retries = 2, retryDelayMs = 400 } = {}) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await axios({
        timeout: 12000,
        ...config,
      });
      return response.data;
    } catch (err) {
      lastError = err;
      if (axios.isCancel(err) || err.name === 'CanceledError') {
        throw err;
      }
      const status = err.response?.status;
      const retryable = !status || status >= 500 || status === 429;
      if (!retryable || attempt === retries) break;
      await sleep(retryDelayMs * (attempt + 1));
    }
  }

  const status = lastError?.response?.status;
  if (status === 429) {
    throw new ApiError(429, 'External API rate limit reached. Please try again shortly.');
  }
  if (lastError?.code === 'ECONNABORTED') {
    throw new ApiError(504, 'External service request timed out.');
  }
  throw new ApiError(
    status && status >= 400 && status < 500 ? status : 502,
    lastError?.response?.data?.reason || lastError?.message || 'External API request failed'
  );
}
