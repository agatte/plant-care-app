import { z } from 'zod';

const sanitize = (val) => val.replace(/<[^>]*>/g, '').trim();

const POT_SIZES = [
  'Small (4-6 inches)',
  'Medium (6-8 inches)',
  'Large (8-10 inches)',
  'Extra Large (10+ inches)',
];

const LOCATIONS = [
  'Living room',
  'Bedroom',
  'Kitchen',
  'Bathroom',
  'Office',
  'Dining room',
  'Hallway',
  'Balcony',
  'Patio',
];

const LIGHT_LEVELS = [
  'Direct sunlight',
  'Bright indirect light',
  'Medium light',
  'Low light',
];

export const createPlantSchema = z.object({
  name: z
    .string({ required_error: 'Plant name is required' })
    .min(1, 'Plant name is required')
    .max(100, 'Plant name must be at most 100 characters')
    .transform(sanitize),
  type: z
    .string({ required_error: 'Plant type is required' })
    .min(1, 'Plant type is required')
    .max(100, 'Plant type must be at most 100 characters')
    .transform(sanitize),
  potSize: z.enum(POT_SIZES, {
    message: `Pot size must be one of: ${POT_SIZES.join(', ')}`,
}),
  location: z.enum(LOCATIONS, {
    message: `Location must be one of: ${LOCATIONS.join(', ')}`,
}),
  lightLevel: z.enum(LIGHT_LEVELS, {
    message: `Light level must be one of: ${LIGHT_LEVELS.join(', ')}`,
}),
  notes: z
    .string()
    .max(1000, 'Notes must be at most 1000 characters')
    .transform(sanitize)
    .optional()
    .nullable(),
}).strip();

export const updatePlantSchema = z.object({
  name: z
    .string()
    .min(1, 'Plant name cannot be empty')
    .max(100, 'Plant name must be at most 100 characters')
    .transform(sanitize)
    .optional(),
  type: z
    .string()
    .min(1, 'Plant type cannot be empty')
    .max(100, 'Plant type must be at most 100 characters')
    .transform(sanitize)
    .optional(),
  potSize: z.enum(POT_SIZES, {
    message: `Pot size must be one of: ${POT_SIZES.join(', ')}`,
}).optional(),
  location: z.enum(LOCATIONS, {
    message: `Location must be one of: ${LOCATIONS.join(', ')}`,
}).optional(),
  lightLevel: z.enum(LIGHT_LEVELS, {
    message: `Light level must be one of: ${LIGHT_LEVELS.join(', ')}`,
}).optional(),
  notes: z
    .string()
    .max(1000, 'Notes must be at most 1000 characters')
    .transform(sanitize)
    .optional()
    .nullable(),
  measuredLightData: z.any().optional(),
}).strip();

export const waterPlantSchema = z.object({
  notes: z
    .string()
    .max(500, 'Notes must be at most 500 characters')
    .transform(sanitize)
    .optional()
    .nullable(),
  wateredAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}/, 'Date must be in YYYY-MM-DD format')
    .optional()
    .nullable(),
  customDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}/, 'Date must be in YYYY-MM-DD format')
    .optional()
    .nullable(),
}).strip();

export const growthPhotoSchema = z.object({
  note: z
    .string()
    .max(500, 'Note must be at most 500 characters')
    .transform(sanitize)
    .optional()
    .nullable(),
  takenAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}/, 'Date must be in YYYY-MM-DD format')
    .optional()
    .nullable(),
}).strip();
