import nodemailer from 'nodemailer';
import { SENDER_NAME_AR, type WeeklyMail } from '../domain/weekly-mail';

// Sends the weekly mail through Gmail's SMTP (decision D17, 6 Dec 2026). SERVER ONLY. SMTP_USER is the sending Gmail address and
// SMTP_APP_PASSWORD a Google «App password» of that account (it needs 2-step verification); both live only in the server environment
// (R8), never in the repository or a chat. The new dependency nodemailer is here because Node has no mail client of its own.

export function isMailerConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_APP_PASSWORD?.trim());
}

export function smtpMailer(): (mail: WeeklyMail) => Promise<void> {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_APP_PASSWORD?.replace(/\s+/g, ''); // Google shows it in groups of four
  if (!user || !pass) throw new Error('SMTP_USER or SMTP_APP_PASSWORD is not set');
  const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  return async (mail) => {
    await transport.sendMail({ from: { name: SENDER_NAME_AR, address: user }, to: mail.to, subject: mail.subject, text: mail.text });
  };
}
