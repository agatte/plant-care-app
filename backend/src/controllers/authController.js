import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { randomUUID } from 'crypto';
import prisma from '../config/database.js';
import { sendVerificationEmail } from '../services/emailService.js';
import { logger } from '../utils/logger.js';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

function generateAccessToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

async function generateRefreshToken(userId) {
  const token = randomUUID();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);
  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
  return { token, expiresAt };
}

function setRefreshTokenCookie(res, token, expiresAt) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    expires: expiresAt,
    path: '/api/auth',
  });
}

export const register = async (req, res) => {
  try {
    const { email, password, name, location } = req.body;

    // Validate input
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    // Validate name
    if (name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }
    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({ error: 'Password must contain at least one uppercase letter' });
    }
    if (!/[a-z]/.test(password)) {
      return res.status(400).json({ error: 'Password must contain at least one lowercase letter' });
    }
    if (!/[0-9]/.test(password)) {
      return res.status(400).json({ error: 'Password must contain at least one number' });
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      return res.status(400).json({ error: 'Password must contain at least one special character' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    // Validate location if provided
    if (location && location.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide a valid location' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24); // 24 hour expiry

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        name: name.trim(),
        location: location ? location.trim() : null,
        emailVerified: false,
        verificationToken,
        verificationExpires,
      },
      select: {
        id: true,
        email: true,
        name: true,
        location: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    // Send verification email
    const emailResult = await sendVerificationEmail(email, name, verificationToken);
    
    if (!emailResult.success) {
      logger.error('Failed to send verification email', { error: emailResult.error });
      // Don't fail registration if email fails - user can resend later
    }

    // Generate tokens
    const token = generateAccessToken(user.id);
    const refreshToken = await generateRefreshToken(user.id);
    setRefreshTokenCookie(res, refreshToken.token, refreshToken.expiresAt);

    res.status(201).json({
      message: 'User created successfully. Please check your email to verify your account.',
      user,
      token,
      emailSent: emailResult.success,
    });
  } catch (error) {
    logger.error('Registration error', { error: error.message });
    res.status(500).json({ error: 'Failed to register user' });
  }
};

export const login = async (req, res) => {
  try {
    const { email: rawEmail, password } = req.body;

    // Validate input
    if (!rawEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const email = rawEmail.trim().toLowerCase();

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate tokens
    const token = generateAccessToken(user.id);
    const refreshToken = await generateRefreshToken(user.id);
    setRefreshTokenCookie(res, refreshToken.token, refreshToken.expiresAt);

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        location: user.location,
        emailVerified: user.emailVerified,
      },
      token,
    });
  } catch (error) {
    logger.error('Login error', { error: error.message });
    res.status(500).json({ error: 'Failed to login' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        location: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    res.json(user);
  } catch (error) {
    logger.error('Get profile error', { error: error.message });
    res.status(500).json({ error: 'Failed to get profile' });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    // Find user with this token
    const user = await prisma.user.findFirst({
      where: {
        verificationToken: token,
        verificationExpires: {
          gte: new Date(), // Token hasn't expired
        },
      },
    });

    if (!user) {
      return res.status(400).json({ 
        error: 'Invalid or expired verification token. Please request a new verification email.' 
      });
    }

    // Mark email as verified and clear token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
        verificationExpires: null,
      },
    });

    res.json({
      message: 'Email verified successfully! You can now use all features.',
      success: true,
    });
  } catch (error) {
    logger.error('Verify email error', { error: error.message });
    res.status(500).json({ error: 'Failed to verify email' });
  }
};

export const resendVerification = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ error: 'Email is already verified' });
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    // Update user with new token
    await prisma.user.update({
      where: { id: userId },
      data: {
        verificationToken,
        verificationExpires,
      },
    });

    // Send verification email
    const emailResult = await sendVerificationEmail(user.email, user.name, verificationToken);

    if (!emailResult.success) {
      return res.status(500).json({ 
        error: 'Failed to send verification email. Please try again later.' 
      });
    }

    res.json({
      message: 'Verification email sent! Please check your inbox.',
      success: true,
    });
  } catch (error) {
    logger.error('Resend verification error', { error: error.message });
    res.status(500).json({ error: 'Failed to resend verification email' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, location } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(location && { location }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        location: true,
        emailVerified: true,
        updatedAt: true,
      },
    });

    res.json({
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    logger.error('Update profile error', { error: error.message });
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

export const updateNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { emailNotifications, notificationTime, notificationFrequency } = req.body;

    // Validate inputs
    if (typeof emailNotifications !== 'boolean') {
      return res.status(400).json({ error: 'Invalid emailNotifications value' });
    }

    if (notificationTime !== undefined && (notificationTime < 0 || notificationTime > 23)) {
      return res.status(400).json({ error: 'Invalid notification time (must be 0-23)' });
    }

    if (notificationFrequency && !['daily', 'weekly', 'off'].includes(notificationFrequency)) {
      return res.status(400).json({ error: 'Invalid notification frequency' });
    }

    // Update user settings
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        emailNotifications,
        notificationTime: notificationTime ?? 9,
        notificationFrequency: notificationFrequency ?? 'daily',
      },
      select: {
        id: true,
        email: true,
        name: true,
        emailNotifications: true,
        notificationTime: true,
        notificationFrequency: true,
      },
    });

    res.json({
      message: 'Notification settings updated successfully',
      user,
    });
  } catch (error) {
    logger.error('Update notification settings error', { error: error.message });
    res.status(500).json({ error: 'Failed to update notification settings' });
  }
};

export const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken) {
      return res.status(401).json({ error: 'No refresh token' });
    }

    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!stored || stored.expiresAt < new Date()) {
      if (stored) await prisma.refreshToken.delete({ where: { id: stored.id } });
      res.clearCookie('refreshToken', { path: '/api/auth' });
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Rotate: delete old, create new
    await prisma.refreshToken.delete({ where: { id: stored.id } });
    const newRefresh = await generateRefreshToken(stored.userId);
    const accessToken = generateAccessToken(stored.userId);

    setRefreshTokenCookie(res, newRefresh.token, newRefresh.expiresAt);
    res.json({ token: accessToken });
  } catch (error) {
    logger.error('Token refresh error', { error: error.message });
    res.status(500).json({ error: 'Failed to refresh token' });
  }
};

export const logoutUser = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    }
    res.clearCookie('refreshToken', { path: '/api/auth' });
    res.json({ message: 'Logged out' });
  } catch (error) {
    logger.error('Logout error', { error: error.message });
    res.status(500).json({ error: 'Failed to logout' });
  }
};

