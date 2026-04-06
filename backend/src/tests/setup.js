import { vi } from 'vitest';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.FRONTEND_URL = 'http://localhost:3000';

// Mock Prisma
vi.mock('../config/database.js', () => {
  return {
    default: {
      user: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      plant: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
      wateringLog: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
      },
      healthCheck: {
        findMany: vi.fn(),
        create: vi.fn(),
        count: vi.fn(),
      },
      growthPhoto: {
        findMany: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
      refreshToken: {
        findUnique: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
      },
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
      $transaction: vi.fn((fn) => fn({
        wateringLog: {
          findFirst: vi.fn(),
          create: vi.fn(),
        },
        plant: {
          update: vi.fn(),
        },
      })),
    },
  };
});

// Mock email service
vi.mock('../services/emailService.js', () => ({
  sendVerificationEmail: vi.fn().mockResolvedValue({ success: true }),
  sendEmail: vi.fn().mockResolvedValue({ messageId: 'test-id' }),
  sendPasswordResetEmail: vi.fn().mockResolvedValue({ success: true }),
}));

// Mock cloudinary
vi.mock('../config/cloudinary.js', () => ({
  default: {
    uploader: {
      upload: vi.fn().mockResolvedValue({
        secure_url: 'https://res.cloudinary.com/test/image.jpg',
        public_id: 'test-public-id',
      }),
      destroy: vi.fn().mockResolvedValue({ result: 'ok' }),
    },
  },
}));

// Mock AI service
vi.mock('../services/aiService.js', () => ({
  analyzePlantHealth: vi.fn().mockResolvedValue({
    status: 'Healthy',
    issues: [],
    recommendations: ['Keep up the good care!'],
    confidence: 0.95,
  }),
  calculateWateringSchedule: vi.fn().mockReturnValue({
    frequency: 7,
    baseFrequency: 7,
    multiplier: 1.0,
  }),
}));

// Mock weather service
vi.mock('../services/weatherService.js', () => ({
  getCurrentWeather: vi.fn().mockResolvedValue({
    temperature: 22,
    humidity: 55,
    description: 'Partly cloudy',
  }),
}));
