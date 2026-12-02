import nodemailer from 'nodemailer';
import "dotenv/config";
import { buildAuthNotificationEmail } from './templates/authEmail.js';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Function to send email (backward-compatible signature)
const sendEmail = async (to, subject, text, html) => {
  if (!to) {
    throw new Error('Recipient email address is required');
  }

  const info = await transporter.sendMail({
    from: `"Orvyn" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });

  console.log("Message sent:", info.messageId);

  return info;
};

const sendAuthNotificationEmail = async (payload) => {
  const { subject, text, html } = buildAuthNotificationEmail(payload);
  return sendEmail(payload?.email, subject, text, html);
};

export default { transporter, sendEmail, sendAuthNotificationEmail };