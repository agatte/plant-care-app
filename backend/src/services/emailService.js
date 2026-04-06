import { BrevoClient } from '@getbrevo/brevo';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

if (!process.env.BREVO_API_KEY) {
  logger.warn(
    'BREVO_API_KEY not set — email sending will fail. See backend/.env.example for setup instructions.'
  );
}

const brevo = new BrevoClient({ apiKey: process.env.BREVO_API_KEY });

const SENDER = { name: 'Plant Care', email: 'anthonygatte@gmail.com' };

export const sendEmail = async ({ to, subject, html }) => {
  const response = await brevo.transactionalEmails.sendTransacEmail({
    sender: SENDER,
    to: [{ email: to }],
    subject,
    htmlContent: html,
  });
  return response;
};

export const sendVerificationEmail = async (email, name, verificationToken) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

  try {
    const data = await sendEmail({
      to: email,
      subject: 'Verify your Plant Care account',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .container {
                background: linear-gradient(to bottom right, #f0fdf4, #dcfce7);
                border-radius: 12px;
                padding: 40px;
                border: 2px solid #bbf7d0;
              }
              .logo {
                background: #16a34a;
                width: 60px;
                height: 60px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0 auto 20px;
                font-size: 32px;
              }
              h1 {
                color: #15803d;
                margin: 0 0 20px;
                text-align: center;
              }
              p {
                margin: 15px 0;
                color: #166534;
              }
              .button {
                display: inline-block;
                background: #16a34a;
                color: white;
                padding: 14px 32px;
                text-decoration: none;
                border-radius: 8px;
                font-weight: 600;
                margin: 20px 0;
                text-align: center;
              }
              .button-container {
                text-align: center;
              }
              .footer {
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #bbf7d0;
                font-size: 12px;
                color: #166534;
                text-align: center;
              }
              .expire-notice {
                background: #fef3c7;
                border: 1px solid #fbbf24;
                border-radius: 6px;
                padding: 12px;
                margin: 15px 0;
                font-size: 14px;
                color: #92400e;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="logo">🌱</div>
              <h1>Welcome to Plant Care!</h1>
              <p>Hi ${name},</p>
              <p>Thanks for signing up! We're excited to help you take care of your plants.</p>
              <p>To get started, please verify your email address by clicking the button below:</p>

              <div class="button-container">
                <a href="${verificationUrl}" class="button">Verify Email Address</a>
              </div>

              <div class="expire-notice">
                ⏱️ This verification link will expire in 24 hours.
              </div>

              <p>If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="word-break: break-all; font-size: 12px; color: #4b5563;">${verificationUrl}</p>

              <p>If you didn't create an account with Plant Care, you can safely ignore this email.</p>

              <div class="footer">
                <p>Happy growing! 🌿</p>
                <p>— The Plant Care Team</p>
              </div>
            </div>
          </body>
        </html>
      `,
    });

    logger.info('Verification email sent', { messageId: data.messageId });
    return { success: true, data };
  } catch (error) {
    logger.error('Failed to send verification email', { error: error.message });
    return { success: false, error: error.message };
  }
};

export const sendPasswordResetEmail = async (email, name, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

  try {
    const data = await sendEmail({
      to: email,
      subject: 'Reset your Plant Care password',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .container {
                background: #f9fafb;
                border-radius: 12px;
                padding: 40px;
                border: 2px solid #e5e7eb;
              }
              h1 {
                color: #1f2937;
                margin: 0 0 20px;
              }
              p {
                margin: 15px 0;
                color: #4b5563;
              }
              .button {
                display: inline-block;
                background: #16a34a;
                color: white;
                padding: 14px 32px;
                text-decoration: none;
                border-radius: 8px;
                font-weight: 600;
                margin: 20px 0;
              }
              .button-container {
                text-align: center;
              }
              .warning {
                background: #fef2f2;
                border: 1px solid #fca5a5;
                border-radius: 6px;
                padding: 12px;
                margin: 15px 0;
                color: #991b1b;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Password Reset Request</h1>
              <p>Hi ${name},</p>
              <p>We received a request to reset your password for your Plant Care account.</p>
              <p>Click the button below to reset your password:</p>

              <div class="button-container">
                <a href="${resetUrl}" class="button">Reset Password</a>
              </div>

              <div class="warning">
                ⚠️ This link will expire in 1 hour. If you didn't request a password reset, please ignore this email.
              </div>

              <p>If the button doesn't work, copy and paste this link:</p>
              <p style="word-break: break-all; font-size: 12px;">${resetUrl}</p>
            </div>
          </body>
        </html>
      `,
    });

    return { success: true, data };
  } catch (error) {
    logger.error('Failed to send password reset email', { error: error.message });
    return { success: false, error: error.message };
  }
};
