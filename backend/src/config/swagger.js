import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'node:url';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Plant Care API',
      version: '1.7.0',
      description: 'REST API for the Plant Care application — manage plants, watering schedules, health analysis, weather data, notifications, and plant recommendations.',
    },
    servers: [
      { url: '/', description: 'Paths include the API prefix' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Plant: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            type: { type: 'string' },
            potSize: { type: 'string', enum: ['Small (4-6 inches)', 'Medium (6-8 inches)', 'Large (8-10 inches)', 'Extra Large (10+ inches)'] },
            location: { type: 'string', enum: ['Living room', 'Bedroom', 'Kitchen', 'Bathroom', 'Office', 'Dining room', 'Hallway', 'Balcony', 'Patio'] },
            lightLevel: { type: 'string', enum: ['Direct sunlight', 'Bright light with some direct sun', 'Bright indirect light', 'Medium light', 'Low light'] },
            lightSource: { type: 'string', enum: ['window', 'mixed', 'grow'], nullable: true },
            growLightHours: { type: 'number', minimum: 0, maximum: 24, nullable: true, description: 'Scheduled hours per day for a mixed or grow light source' },
            soilMix: { type: 'string', enum: ['fast', 'retentive'], nullable: true },
            imageUrl: { type: 'string', nullable: true },
            notes: { type: 'string', nullable: true },
            wateringFrequency: { type: 'integer', description: 'Estimated check interval in days including current climate' },
            baseWateringFrequency: { type: 'integer', description: 'Base before climate adjustment' },
            wateringOverrideDays: { type: 'integer', minimum: 1, maximum: 90, nullable: true, description: 'Null uses automatic timing' },
            nextWateringDate: { type: 'string', format: 'date-time', description: 'Next inspection day including soil observations, expressed at noon UTC' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CreatePlant: {
          type: 'object',
          required: ['name', 'type', 'potSize', 'location', 'lightLevel'],
          properties: {
            name: { type: 'string', maxLength: 100 },
            type: { type: 'string', maxLength: 100 },
            potSize: { type: 'string', enum: ['Small (4-6 inches)', 'Medium (6-8 inches)', 'Large (8-10 inches)', 'Extra Large (10+ inches)'] },
            location: { type: 'string', enum: ['Living room', 'Bedroom', 'Kitchen', 'Bathroom', 'Office', 'Dining room', 'Hallway', 'Balcony', 'Patio'] },
            lightLevel: { type: 'string', enum: ['Direct sunlight', 'Bright light with some direct sun', 'Bright indirect light', 'Medium light', 'Low light'] },
            lightSource: { type: 'string', enum: ['window', 'mixed', 'grow'], nullable: true },
            growLightHours: { type: 'number', minimum: 0, maximum: 24, nullable: true, description: 'Scheduled hours per day for a mixed or grow light source' },
            soilMix: { type: 'string', enum: ['fast', 'retentive'], nullable: true },
            notes: { type: 'string', maxLength: 1000, nullable: true },
          },
        },
        MoistureObservation: {
          type: 'object', additionalProperties: false, required: ['method'],
          description: 'Touch requires a condition and no number. A meter requires 1–10 and a sensor requires 0–100 percent. A number alone carries no soil interpretation.',
          properties: {
            method: { type: 'string', enum: ['touch', 'meter', 'sensor'] },
            observedAt: { type: 'string', format: 'date-time', description: 'Past or present instant with offset. Defaults to now.' },
            condition: { type: 'string', enum: ['dry', 'damp', 'wet'] },
            value: { type: 'number', minimum: 0, maximum: 100 },
            depthInches: { type: 'number', minimum: 0, maximum: 60 },
            temperatureF: { type: 'number', minimum: -50, maximum: 150 },
            humidityPercent: { type: 'number', minimum: 0, maximum: 100 },
            note: { type: 'string', maxLength: 500 },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            location: { type: 'string', nullable: true },
            emailVerified: { type: 'boolean' },
            emailNotifications: { type: 'boolean' },
            notificationTime: { type: 'integer', minimum: 0, maximum: 23 },
            notificationFrequency: { type: 'string', enum: ['daily', 'weekly', 'off'] },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        ValidationError: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Validation failed' },
            details: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        HealthCheck: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            status: { type: 'string', enum: ['Healthy', 'Needs Attention', 'Critical'] },
            issues: { type: 'array', items: { type: 'string' } },
            recommendations: { type: 'array', items: { type: 'string' } },
            imageUrl: { type: 'string', nullable: true },
            analyzedAt: { type: 'string', format: 'date-time' },
          },
        },
        WateringLog: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            plantId: { type: 'string', format: 'uuid' },
            wateredAt: { type: 'string', format: 'date-time' },
            notes: { type: 'string', nullable: true },
            temperature: { type: 'number', nullable: true },
          },
        },
      },
    },
  },
  apis: [fileURLToPath(new URL('../routes/', import.meta.url)).replaceAll('\\', '/') + '*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
