import { z } from 'zod';

const sanitize = (val) => val.replace(/<[^>]*>/g, '').trim();

export const updateProfileSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters')
    .transform(sanitize)
    .optional(),
  location: z
    .string()
    .min(2, 'Location must be at least 2 characters')
    .max(200, 'Location must be at most 200 characters')
    .transform(sanitize)
    .optional(),
}).strict();

export const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean({ required_error: 'emailNotifications is required' }),
  notificationTime: z
    .number()
    .int()
    .min(0, 'Hour must be between 0 and 23')
    .max(23, 'Hour must be between 0 and 23')
    .optional(),
  notificationFrequency: z
    .enum(['daily', 'weekly', 'off'], {
      message: 'Frequency must be daily, weekly, or off',
    })
    .optional(),
}).strict();
