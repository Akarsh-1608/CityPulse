import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let transporter = null;

function getTransporter() {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return transporter;
}

export const emailService = {
  isConfigured() {
    return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
  },

  async sendAlertEmail({ to, subject, text }) {
    const client = getTransporter();
    if (!client) {
      return { delivered: false, reason: 'SMTP is not configured' };
    }

    try {
      await client.sendMail({
        from: env.smtpFrom,
        to,
        subject,
        text,
      });
      return { delivered: true };
    } catch (err) {
      logger.warn('Email delivery failed', { error: err.message });
      return { delivered: false, reason: err.message };
    }
  },
};
