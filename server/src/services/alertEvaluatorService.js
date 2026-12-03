import { Alert } from '../models/Alert.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { UserSettings } from '../models/UserSettings.js';
import { openMeteoService } from './openMeteoService.js';
import { emailService } from './emailService.js';
import { isDbConnected } from '../config/db.js';

function evaluateRule(alert, weather, aqi) {
  const cur = weather?.current || {};
  const daily = weather?.daily || {};
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayIdx = Math.max(0, daily.time?.findIndex((d) => d >= todayStr) ?? 0);

  const curTemp = cur.temperature_2m;
  const maxRainProb = daily.precipitation_probability_max?.[todayIdx];
  const precipSum = daily.precipitation_sum?.[todayIdx];
  const weatherCode = cur.weather_code ?? daily.weather_code?.[todayIdx];
  const usAqi = aqi?.current?.us_aqi;

  switch (alert.ruleType) {
    case 'temp_above':
      if (curTemp !== undefined && curTemp > alert.threshold) {
        return {
          matched: true,
          title: `High Temperature Alert: ${alert.city.name}`,
          message: `Current temperature in ${alert.city.name} is ${curTemp}°C, exceeding your threshold of ${alert.threshold}°C.`,
          signature: `temp:${todayStr}:${alert.threshold}`,
        };
      }
      return { matched: false };

    case 'rain_prob_above':
      if (maxRainProb !== undefined && maxRainProb > alert.threshold) {
        return {
          matched: true,
          title: `Rain Probability Alert: ${alert.city.name}`,
          message: `Forecast rain probability today in ${alert.city.name} is ${maxRainProb}%, exceeding ${alert.threshold}%.`,
          signature: `rain_prob:${todayStr}:${alert.threshold}`,
        };
      }
      return { matched: false };

    case 'aqi_above':
      if (usAqi !== undefined && usAqi > alert.threshold) {
        return {
          matched: true,
          title: `Air Quality Alert: ${alert.city.name}`,
          message: `US AQI in ${alert.city.name} is ${usAqi}, exceeding your threshold of ${alert.threshold}.`,
          signature: `aqi:${todayStr}:${alert.threshold}`,
        };
      }
      return { matched: false };

    case 'heavy_rainfall':
      if (precipSum !== undefined && precipSum >= 15) {
        return {
          matched: true,
          title: `Heavy Rainfall Forecast: ${alert.city.name}`,
          message: `Heavy rainfall of ${precipSum.toFixed(1)} mm is forecast today in ${alert.city.name}.`,
          signature: `heavy_rain:${todayStr}`,
        };
      }
      return { matched: false };

    case 'severe_weather':
      if (weatherCode !== undefined && [95, 96, 99, 82].includes(Number(weatherCode))) {
        return {
          matched: true,
          title: `Severe Weather Warning: ${alert.city.name}`,
          message: `Thunderstorm or severe shower conditions (WMO code ${weatherCode}) detected for ${alert.city.name}.`,
          signature: `severe:${todayStr}:${weatherCode}`,
        };
      }
      return { matched: false };

    default:
      return { matched: false };
  }
}

export const alertEvaluatorService = {
  async evaluateAlertsForQuery(filter = { enabled: true }) {
    if (!isDbConnected()) {
      return { checkedCount: 0, triggeredCount: 0 };
    }

    const alerts = await Alert.find(filter);
    let triggeredCount = 0;

    for (const alert of alerts) {
      try {
        const [weather, aqi] = await Promise.all([
          openMeteoService.getWeatherForecast({
            latitude: alert.city.latitude,
            longitude: alert.city.longitude,
            days: 3,
            pastDays: 0,
          }),
          openMeteoService
            .getAirQuality({
              latitude: alert.city.latitude,
              longitude: alert.city.longitude,
              days: 2,
            })
            .catch(() => null),
        ]);

        alert.lastEvaluatedAt = new Date();
        const evaluation = evaluateRule(alert, weather, aqi);

        if (evaluation.matched) {
          const dedupeKey = `${alert._id.toString()}:${evaluation.signature}`;
          const existing = await Notification.findOne({ dedupeKey });

          if (!existing) {
            let deliveryChannel = 'in-app';
            let deliveryStatus = 'delivered';

            const userSettings = await UserSettings.findOne({ userId: alert.userId });
            if (userSettings?.emailNotifications && emailService.isConfigured()) {
              const user = await User.findById(alert.userId);
              if (user?.email) {
                const emailRes = await emailService.sendAlertEmail({
                  to: user.email,
                  subject: `[CityPulse] ${evaluation.title}`,
                  text: evaluation.message,
                });
                if (emailRes.delivered) {
                  deliveryChannel = 'both';
                }
              }
            }

            await Notification.create({
              userId: alert.userId,
              alertId: alert._id,
              title: evaluation.title,
              message: evaluation.message,
              cityName: alert.city.name,
              deliveryChannel,
              deliveryStatus,
              dedupeKey,
            });

            alert.lastTriggeredAt = new Date();
            alert.lastTriggerSignature = evaluation.signature;
            triggeredCount += 1;
          }
        }

        await alert.save();
      } catch {
        // continue checking remaining alerts if one upstream city request fails
      }
    }

    return { checkedCount: alerts.length, triggeredCount };
  },
};
