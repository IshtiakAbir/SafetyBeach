import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});

export const sendAlertEmail = (to, beach, alert) => {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('[Feature2 mailService] GMAIL_USER/GMAIL_APP_PASSWORD not set; skipping email.');
    return Promise.resolve();
  }

  return transporter.sendMail({
    from: `SafetyBeach <${process.env.GMAIL_USER}>`,
    to,
    subject: `⚠️ ${alert.severity}: ${alert.type.replace('_', ' ')} at ${beach}`,
    text: `${alert.message}\n\nStay safe and avoid the water until conditions improve.`
  });
};
