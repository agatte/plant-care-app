import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { app } from '../server.js';
import prisma from '../config/database.js';
import { sendVerificationEmail } from '../services/emailService.js';

const VALID_PASSWORD = 'Test123!@';

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  location: 'New York',
  emailVerified: false,
  createdAt: new Date(),
};

function authToken(userId = 'user-1') {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

beforeEach(() => {
  vi.clearAllMocks();
  // Restore default mock return values after clearAllMocks resets them
  sendVerificationEmail.mockResolvedValue({ success: true });
  // Mock refresh token creation for login/register
  prisma.refreshToken.create.mockResolvedValue({ id: 'rt-1', token: 'refresh-token' });
});

// ─── Registration ───────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  it('creates a user with valid input', async () => {
    prisma.user.findUnique.mockResolvedValue(null); // no existing user
    prisma.user.create.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: VALID_PASSWORD });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.token).toBeDefined();
    expect(res.body.emailSent).toBe(true);
    expect(sendVerificationEmail).toHaveBeenCalledOnce();
  });

  it('rejects missing required fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  it('rejects invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'not-an-email', password: VALID_PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/valid email/i);
  });

  it('rejects weak passwords — too short', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'Ab1!' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/8 characters/i);
  });

  it('rejects weak passwords — no uppercase', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'test123!@' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/uppercase/i);
  });

  it('rejects weak passwords — no special character', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'Test12345' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/special character/i);
  });

  it('rejects duplicate email', async () => {
    prisma.user.findUnique.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: VALID_PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already exists/i);
  });

  it('succeeds even if verification email fails', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(mockUser);
    sendVerificationEmail.mockResolvedValueOnce({ success: false, error: 'SMTP down' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: VALID_PASSWORD });

    expect(res.status).toBe(201);
    expect(res.body.emailSent).toBe(false);
  });

  it('lowercases email before storing', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(mockUser);

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'Test@EXAMPLE.com', password: VALID_PASSWORD });

    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ email: 'test@example.com' }),
      })
    );
  });
});

// ─── Login ──────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  const hashedPassword = bcrypt.hashSync(VALID_PASSWORD, 10);

  it('returns token on valid credentials', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...mockUser, password: hashedPassword });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: VALID_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user.password).toBeUndefined(); // password not leaked
  });

  it('rejects missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com' });

    expect(res.status).toBe(400);
  });

  it('rejects unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: VALID_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it('rejects wrong password', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...mockUser, password: hashedPassword });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'WrongPass1!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it('lowercases and trims email', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...mockUser, password: hashedPassword });

    await request(app)
      .post('/api/auth/login')
      .send({ email: '  Test@Example.COM  ', password: VALID_PASSWORD });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'test@example.com' },
    });
  });
});

// ─── Email Verification ─────────────────────────────────────────

describe('GET /api/auth/verify-email', () => {
  it('verifies email with valid token', async () => {
    prisma.user.findFirst.mockResolvedValue(mockUser);
    prisma.user.update.mockResolvedValue({ ...mockUser, emailVerified: true });

    const res = await request(app)
      .get('/api/auth/verify-email?token=valid-token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          emailVerified: true,
          verificationToken: null,
          verificationExpires: null,
        }),
      })
    );
  });

  it('rejects missing token', async () => {
    const res = await request(app)
      .get('/api/auth/verify-email');

    expect(res.status).toBe(400);
  });

  it('rejects expired/invalid token', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/auth/verify-email?token=expired-token');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid or expired/i);
  });
});

// ─── Profile ────────────────────────────────────────────────────

describe('GET /api/auth/profile', () => {
  it('returns profile for authenticated user', async () => {
    // Auth middleware lookup
    prisma.user.findUnique.mockResolvedValueOnce(mockUser);
    // getProfile lookup
    prisma.user.findUnique.mockResolvedValueOnce(mockUser);

    const res = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.email).toBe('test@example.com');
    expect(res.body.emailVerified).toBeDefined();
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app)
      .get('/api/auth/profile');

    expect(res.status).toBe(401);
  });

  it('rejects invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid-token');

    expect(res.status).toBe(401);
  });
});

// ─── Resend Verification ────────────────────────────────────────

describe('POST /api/auth/resend-verification', () => {
  it('sends new verification email', async () => {
    // Auth middleware
    prisma.user.findUnique.mockResolvedValueOnce(mockUser);
    // resendVerification lookup
    prisma.user.findUnique.mockResolvedValueOnce({ ...mockUser, emailVerified: false });
    prisma.user.update.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/resend-verification')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(sendVerificationEmail).toHaveBeenCalled();
  });

  it('rejects if already verified', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(mockUser);
    prisma.user.findUnique.mockResolvedValueOnce({ ...mockUser, emailVerified: true });

    const res = await request(app)
      .post('/api/auth/resend-verification')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already verified/i);
  });
});

// ─── Update Profile ─────────────────────────────────────────────

describe('PUT /api/auth/profile', () => {
  it('updates name and location', async () => {
    const updated = { ...mockUser, name: 'New Name', location: 'Boston' };
    prisma.user.findUnique.mockResolvedValueOnce(mockUser);
    prisma.user.update.mockResolvedValue(updated);

    const res = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({ name: 'New Name', location: 'Boston' });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('New Name');
  });
});

// ─── Token Refresh ─────────────────────────────────────────────

describe('POST /api/auth/refresh', () => {
  it('returns new access token with valid refresh token', async () => {
    const storedToken = {
      id: 'rt-1',
      token: 'valid-refresh-token',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };
    prisma.refreshToken.findUnique.mockResolvedValue(storedToken);
    prisma.refreshToken.delete.mockResolvedValue(storedToken);
    prisma.refreshToken.create.mockResolvedValue({ id: 'rt-2', token: 'new-refresh-token' });

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', 'refreshToken=valid-refresh-token');

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(prisma.refreshToken.delete).toHaveBeenCalledWith({ where: { id: 'rt-1' } });
    expect(prisma.refreshToken.create).toHaveBeenCalled();
  });

  it('rejects when no refresh token cookie', async () => {
    const res = await request(app)
      .post('/api/auth/refresh');

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/no refresh token/i);
  });

  it('rejects expired refresh token', async () => {
    const storedToken = {
      id: 'rt-1',
      token: 'expired-token',
      userId: 'user-1',
      expiresAt: new Date(Date.now() - 1000), // expired
    };
    prisma.refreshToken.findUnique.mockResolvedValue(storedToken);
    prisma.refreshToken.delete.mockResolvedValue(storedToken);

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', 'refreshToken=expired-token');

    expect(res.status).toBe(401);
    expect(prisma.refreshToken.delete).toHaveBeenCalled();
  });

  it('rejects unknown refresh token', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', 'refreshToken=unknown-token');

    expect(res.status).toBe(401);
  });
});

// ─── Logout ────────────────────────────────────────────────────

describe('POST /api/auth/logout', () => {
  it('clears refresh token from DB and cookie', async () => {
    prisma.user.findUnique.mockResolvedValue(mockUser);
    prisma.refreshToken.deleteMany.mockResolvedValue({ count: 1 });

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${authToken()}`)
      .set('Cookie', 'refreshToken=some-token');

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/logged out/i);
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { token: 'some-token' } });
  });

  it('succeeds even without refresh token cookie', async () => {
    prisma.user.findUnique.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
  });
});
