import nodemailer from 'nodemailer';
import { mapsLink } from './geoUtils.js';

/**
 * Sends SOS email notifications using the same Gmail credentials that the
 * weather-alert emails already use (GMAIL_USER / GMAIL_APP_PASSWORD).
 *
 * Recipients:
 *   - every notified responder that has an `email`
 *   - SOS_CONTROL_EMAIL (optional, comma-separated) — a control-room inbox
 *
 * If Gmail is not configured, it logs the alert to the console instead so
 * the SOS flow still works in development.
 */

let transporter = null;
const getTransporter = () => {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
    });
  }
  return transporter;
};

const label = (s) => String(s || '').replace(/_/g, ' ');

export const buildSOSText = (sos, headline = 'NEW EMERGENCY SOS') => {
  const [lng, lat] = sos.location.coordinates;
  return [
    `🆘 ${headline} — SafetyBeach`,
    '',
    `Emergency: ${label(sos.emergencyType)}`,
    `Traveller: ${sos.userName}${sos.contactPhone ? ` (${sos.contactPhone})` : ''}`,
    `People involved: ${sos.peopleCount || 1}`,
    sos.message ? `Message: ${sos.message}` : null,
    '',
    `Location: ${lat.toFixed(6)}, ${lng.toFixed(6)}${sos.accuracy ? ` (±${Math.round(sos.accuracy)} m)` : ''}`,
    sos.nearestPlace?.name ? `Near: ${sos.nearestPlace.name} (~${sos.nearestPlace.distanceKm} km)` : null,
    `Map: ${mapsLink(lat, lng)}`,
    '',
    `SOS ID: ${sos._id}`,
    `Raised at: ${new Date(sos.createdAt || Date.now()).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })} (Dhaka time)`
  ]
    .filter((l) => l !== null)
    .join('\n');
};

/**
 * Notify responders about an SOS. Never throws — returns the list of
 * email addresses that were successfully sent to.
 */
export const notifyResponders = async (sos, responders = [], headline) => {
  const text = buildSOSText(sos, headline);
  const control = (process.env.SOS_CONTROL_EMAIL || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
  const recipients = [...new Set([...responders.map((r) => r.email).filter(Boolean), ...control])];

  const t = getTransporter();
  if (!t || recipients.length === 0) {
    console.log(`\n[Feature2 SOS] (email not sent — ${!t ? 'Gmail not configured' : 'no recipient emails'})\n${text}\n`);
    return [];
  }

  const results = await Promise.allSettled(
    recipients.map((to) =>
      t.sendMail({
        from: `SafetyBeach SOS <${process.env.GMAIL_USER}>`,
        to,
        subject: `🆘 ${headline || 'SOS'}: ${label(sos.emergencyType)} — ${sos.nearestPlace?.name || 'location attached'}`,
        text
      })
    )
  );

  const sent = recipients.filter((_, i) => results[i].status === 'fulfilled');
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`[Feature2 SOS] Email to ${recipients[i]} failed:`, r.reason?.message);
  });
  return sent;
};
