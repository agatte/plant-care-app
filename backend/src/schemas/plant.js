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
  'Bright light with some direct sun',
  'Bright indirect light',
  'Medium light',
  'Low light',
];

// The Add form sends multipart text while Edit uses JSON.
const growingConditions = {
  lightSource: z.enum(['window', 'mixed', 'grow']).nullish(),
  growLightHours: z.preprocess(value =>
    typeof value === 'string' && /^\d+(\.\d+)?$/.test(value) ? Number(value) : value,
    z.number().min(0).max(24).nullish()),
  soilMix: z.enum(['fast', 'retentive']).nullish(),
};

export const createPlantSchema = z.object({
  ...growingConditions,
  name: z
    .string({ required_error: 'Plant name is required' })
    .min(1, 'Plant name is required')
    .max(100, 'Plant name must be at most 100 characters')
    .transform(sanitize).pipe(z.string().min(1)),
  type: z
    .string({ required_error: 'Plant type is required' })
    .min(1, 'Plant type is required')
    .max(100, 'Plant type must be at most 100 characters')
    .transform(sanitize).pipe(z.string().min(1)),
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
  ...growingConditions,
  name: z
    .string()
    .min(1, 'Plant name cannot be empty')
    .max(100, 'Plant name must be at most 100 characters')
    .transform(sanitize).pipe(z.string().min(1))
    .optional(),
  type: z
    .string()
    .min(1, 'Plant type cannot be empty')
    .max(100, 'Plant type must be at most 100 characters')
    .transform(sanitize).pipe(z.string().min(1))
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
  wateringOverrideDays: z.number().int().min(1).max(90).nullable().optional(),
}).strip();

const datedEvent = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);

export const waterPlantSchema = z.object({
  notes: z.string().max(500).transform(sanitize).nullish(),
  wateredAt: datedEvent.nullish(),
  customDate: datedEvent.nullish(),
}).strip().refine(v => !(v.wateredAt && v.customDate), { message: 'Choose one watering date.' });

export const moistureSchema = z.object({
  observedAt: z.iso.datetime({ offset: true }).optional(),
  method: z.enum(['touch', 'meter', 'sensor']),
  condition: z.enum(['dry', 'damp', 'wet']).optional(),
  value: z.number().min(0).max(100).optional(),
  depthInches: z.number().min(0).max(60).optional(),
  temperatureF: z.number().min(-50).max(150).optional(),
  humidityPercent: z.number().min(0).max(100).optional(),
  note: z.string().max(500).transform(sanitize).optional(),
}).strict().refine(v => {
  if (v.method === 'touch') return v.value === undefined && !!v.condition;
  if (v.method === 'meter') return v.value >= 1 && v.value <= 10;
  return v.value !== undefined;
}, { message: 'Select a soil condition by touch, a 1–10 meter reading or a 0–100 percentage.' });

export const growthPhotoSchema = z.object({
  note: z
    .string()
    .max(500, 'Note must be at most 500 characters')
    .transform(sanitize)
    .optional()
    .nullable(),
  takenAt: datedEvent.nullish(),
}).strip();
