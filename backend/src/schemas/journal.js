import { z } from 'zod';
import { gardenDay, dayStamp } from '../services/careSchedule.js';

export const entrySchema = z.object({
  day: z.string().regex(/^\d{4}-\d\d-\d\d$/).refine(day => {
    const date = dayStamp(day);
    return Number.isFinite(+date) && date.toISOString().slice(0, 10) === day && day <= gardenDay();
  }, 'Choose a valid date through today.'),
  kind: z.enum(['Observation', 'Care', 'Repotting', 'Light', 'Plan', 'History']),
  text: z.string().trim().min(1).max(2000).regex(/^[^\u0000]*$/),
}).strict();

export const journalSchema = z.object({ entries: z.array(entrySchema).min(1).max(50) }).strict();
