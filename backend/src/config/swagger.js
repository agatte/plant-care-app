import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Plant Care API',
      version: '1.7.0',
      description: 'REST API for the Plant Care application — manage plants, watering schedules, health analysis, weather data, notifications, and plant recommendations.',
    },
    servers: [
      { url: '/api', description: 'API base path' },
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
            lightLevel: { type: 'string', enum: ['Direct sunlight', 'Bright indirect light', 'Medium light', 'Low light'] },
            imageUrl: { type: 'string', nullable: true },
            notes: { type: 'string', nullable: true },
            wateringFrequency: { type: 'integer', description: 'Days between watering (weather-adjusted)' },
            nextWateringDate: { type: 'string', format: 'date-time' },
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
            lightLevel: { type: 'string', enum: ['Direct sunlight', 'Bright indirect light', 'Medium light', 'Low light'] },
            notes: { type: 'string', maxLength: 1000, nullable: true },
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
  apis: ['./src/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
