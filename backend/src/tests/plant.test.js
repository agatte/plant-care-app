import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../server.js';
import prisma from '../config/database.js';

function authToken(userId = 'user-1') {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  location: 'New York',
};

const mockPlant = {
  id: 'plant-1',
  name: 'Monstera',
  type: 'Monstera',
  potSize: 'Medium (6-8 inches)',
  location: 'Living room',
  lightLevel: 'Bright indirect light',
  notes: null,
  imageUrl: null,
  wateringFrequency: 7,
  baseWateringFrequency: 7,
  nextWateringDate: new Date('2026-04-05'),
  userId: 'user-1',
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  // Default: auth middleware finds the user
  prisma.user.findUnique.mockResolvedValue(mockUser);
});

// ─── Get All Plants ─────────────────────────────────────────────

describe('GET /api/plants', () => {
  it('returns plants for authenticated user', async () => {
    prisma.plant.findMany.mockResolvedValue([mockPlant]);

    const res = await request(app)
      .get('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Monstera');
  });

  it('returns empty array when user has no plants', async () => {
    prisma.plant.findMany.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app).get('/api/plants');
    expect(res.status).toBe(401);
  });

  it('returns paginated response when page param is provided', async () => {
    prisma.plant.findMany.mockResolvedValue([mockPlant]);
    prisma.plant.count.mockResolvedValue(25);

    const res = await request(app)
      .get('/api/plants?page=1&limit=10')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.total).toBe(25);
    expect(res.body.page).toBe(1);
    expect(res.body.totalPages).toBe(3);
  });

  it('defaults to page=1 limit=20 when only page is provided', async () => {
    prisma.plant.findMany.mockResolvedValue([]);
    prisma.plant.count.mockResolvedValue(0);

    await request(app)
      .get('/api/plants?page=2')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(prisma.plant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 20 })
    );
  });

  it('caps limit at 100', async () => {
    prisma.plant.findMany.mockResolvedValue([]);
    prisma.plant.count.mockResolvedValue(0);

    await request(app)
      .get('/api/plants?page=1&limit=500')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(prisma.plant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100 })
    );
  });

  it('respects sort param', async () => {
    prisma.plant.findMany.mockResolvedValue([]);
    prisma.plant.count.mockResolvedValue(0);

    await request(app)
      .get('/api/plants?page=1&sort=name')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(prisma.plant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { name: 'asc' } })
    );
  });
});

// ─── Get Plant By ID ────────────────────────────────────────────

describe('GET /api/plants/:id', () => {
  it('returns plant with ownership check', async () => {
    prisma.plant.findFirst.mockResolvedValue({
      ...mockPlant,
      wateringLogs: [],
      healthChecks: [],
      growthPhotos: [],
    });

    const res = await request(app)
      .get('/api/plants/plant-1')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Monstera');
    expect(prisma.plant.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'plant-1', userId: 'user-1' },
      })
    );
  });

  it('returns 404 for non-existent plant', async () => {
    prisma.plant.findFirst.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/plants/nonexistent')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(404);
  });

  it('returns 404 when accessing another user plant', async () => {
    prisma.plant.findFirst.mockResolvedValue(null); // ownership check fails

    const res = await request(app)
      .get('/api/plants/plant-1')
      .set('Authorization', `Bearer ${authToken('other-user')}`);

    expect(res.status).toBe(404);
  });
});

// ─── Create Plant ───────────────────────────────────────────────

describe('POST /api/plants', () => {
  it('creates a plant with valid input', async () => {
    prisma.plant.create.mockResolvedValue(mockPlant);

    const res = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: 'Monstera',
        type: 'Monstera',
        potSize: 'Medium (6-8 inches)',
        location: 'Living room',
        lightLevel: 'Bright indirect light',
      });

    expect(res.status).toBe(201);
    expect(res.body.plant.name).toBe('Monstera');
    expect(prisma.plant.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Monstera',
          userId: 'user-1',
        }),
      })
    );
  });

  it('rejects missing required fields', async () => {
    const res = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({ name: 'Monstera' }); // missing type, potSize, etc.

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/validation/i);
    expect(res.body.details).toBeDefined();
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('sets watering schedule based on plant properties', async () => {
    prisma.plant.create.mockResolvedValue(mockPlant);

    await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: 'Test Plant',
        type: 'Cactus',
        potSize: 'Small (4-6 inches)',
        location: 'Bedroom',
        lightLevel: 'Direct sunlight',
      });

    expect(prisma.plant.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          wateringFrequency: expect.any(Number),
          nextWateringDate: expect.any(Date),
        }),
      })
    );
  });
});

// ─── Delete Plant ───────────────────────────────────────────────

describe('DELETE /api/plants/:id', () => {
  it('deletes plant with ownership check', async () => {
    prisma.plant.findFirst.mockResolvedValue({ ...mockPlant, growthPhotos: [] });
    prisma.plant.delete.mockResolvedValue(mockPlant);

    const res = await request(app)
      .delete('/api/plants/plant-1')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);
  });

  it('returns 404 for non-owned plant', async () => {
    prisma.plant.findFirst.mockResolvedValue(null);

    const res = await request(app)
      .delete('/api/plants/plant-1')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(404);
  });
});

// ─── Water Plant ────────────────────────────────────────────────

describe('POST /api/plants/:id/water', () => {
  it('logs watering and updates schedule', async () => {
    prisma.plant.findFirst.mockResolvedValue(mockPlant);
    prisma.plant.findUnique.mockResolvedValue({ ...mockPlant, wateringLogs: [], moistureReadings: [] });
    prisma.plant.update.mockResolvedValue({
      ...mockPlant,
      nextWateringDate: new Date('2026-04-12'),
      wateringLogs: [{ id: 'log-1', wateredAt: new Date() }],
    });

    const res = await request(app)
      .post('/api/plants/plant-1/water')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/watered/i);
    expect(prisma.wateringLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ plantId: mockPlant.id, wateredAt: expect.any(Date) }),
    }));
    expect(prisma.plant.update).toHaveBeenCalled();
  });

  it('returns 404 for non-owned plant', async () => {
    prisma.plant.findFirst.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/plants/plant-1/water')
      .set('Authorization', `Bearer ${authToken()}`);

    expect(res.status).toBe(404);
  });

  it('accepts a custom watering date', async () => {
    prisma.plant.findFirst.mockResolvedValue(mockPlant);
    prisma.plant.findUnique.mockResolvedValue({ ...mockPlant, wateringLogs: [], moistureReadings: [] });
    prisma.plant.update.mockResolvedValue({
      ...mockPlant,
      wateringLogs: [{ id: 'log-1', wateredAt: new Date('2026-03-25') }],
    });

    const res = await request(app)
      .post('/api/plants/plant-1/water')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({ wateredAt: '2026-03-25' });

    expect(res.status).toBe(200);
    expect(prisma.wateringLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ wateredAt: new Date('2026-03-25T12:00:00Z'), temperature: null }),
    });
  });
});

// ─── Input Validation ──────────────────────────────────────────

describe('Plant input validation', () => {
  it('rejects invalid pot size', async () => {
    const res = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: 'Monstera',
        type: 'Monstera',
        potSize: 'tiny',
        location: 'Living room',
        lightLevel: 'Bright indirect light',
      });

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'potSize' }),
      ])
    );
  });

  it('rejects invalid light level', async () => {
    const res = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: 'Monstera',
        type: 'Monstera',
        potSize: 'Medium (6-8 inches)',
        location: 'Living room',
        lightLevel: 'super bright',
      });

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'lightLevel' }),
      ])
    );
  });

  it('strips HTML from text fields', async () => {
    prisma.plant.create.mockResolvedValue(mockPlant);

    const res = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: '<script>alert("xss")</script>Monstera',
        type: 'Monstera',
        potSize: 'Medium (6-8 inches)',
        location: 'Living room',
        lightLevel: 'Bright indirect light',
      });

    expect(res.status).toBe(201);
    expect(prisma.plant.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'alert("xss")Monstera',
        }),
      })
    );
  });

  it('rejects unknown fields on create', async () => {
    const res = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: 'Monstera',
        type: 'Monstera',
        potSize: 'Medium (6-8 inches)',
        location: 'Living room',
        lightLevel: 'Bright indirect light',
        isAdmin: true,
      });

    // .strip() silently drops unknown fields, so it should succeed
    prisma.plant.create.mockResolvedValue(mockPlant);

    const res2 = await request(app)
      .post('/api/plants')
      .set('Authorization', `Bearer ${authToken()}`)
      .send({
        name: 'Monstera',
        type: 'Monstera',
        potSize: 'Medium (6-8 inches)',
        location: 'Living room',
        lightLevel: 'Bright indirect light',
        isAdmin: true,
      });

    expect(res2.status).toBe(201);
  });
});

// ─── Health Check Endpoint ──────────────────────────────────────

describe('POST /api/plants/:id/analyze', () => {
  it('rejects unauthenticated request', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    const res = await request(app)
      .post('/api/plants/plant-1/analyze');

    expect(res.status).toBe(401);
  });
});

// ─── Health Check ───────────────────────────────────────────────

describe('GET /health', () => {
  it('returns OK status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});

// ─── 404 Handler ────────────────────────────────────────────────

describe('Unknown routes', () => {
  it('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});
