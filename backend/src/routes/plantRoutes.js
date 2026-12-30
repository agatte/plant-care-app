import express from 'express';
import {
  addJournal, editJournal,
  getAllPlants,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
  waterPlant,
  addMoistureReading,
  analyzeHealth,
  applyWateringSuggestion,
  deleteWateringLog,
  updatePlantPhoto,
  addGrowthPhoto,
  getGrowthPhotos,
  deleteGrowthPhoto,
} from '../controllers/plantController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPlantSchema, updatePlantSchema, waterPlantSchema, moistureSchema, growthPhotoSchema } from '../schemas/plant.js';

import { entrySchema, journalSchema } from '../schemas/journal.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);
router.post('/:id/journal', validate(journalSchema), addJournal);
router.put('/:id/journal/:entryId', validate(entrySchema), editJournal);

/**
 * @openapi
 * /api/plants:
 *   get:
 *     summary: Get all plants for the authenticated user
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of plants per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [name, dateAdded, nextWatering]
 *         description: Sort field
 *     responses:
 *       200:
 *         description: List of plants. Returns array without pagination params; returns { data, total, page, totalPages } with pagination params.
 *         content:
 *           application/json:
 *             schema:
 *               oneOf:
 *                 - type: array
 *                   items:
 *                     $ref: '#/components/schemas/Plant'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Plant'
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', getAllPlants);
/**
 * @openapi
 * /api/plants/{id}:
 *   get:
 *     summary: Get a plant by ID
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     responses:
 *       200:
 *         description: Plant details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Plant'
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id', getPlantById);
/**
 * @openapi
 * /api/plants:
 *   post:
 *     summary: Create a new plant
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreatePlant'
 *     responses:
 *       201:
 *         description: Plant created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Plant'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', validate(createPlantSchema), createPlant);
/**
 * @openapi
 * /api/plants/{id}/photo:
 *   put:
 *     summary: Update a plant's photo
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Plant photo image file
 *     responses:
 *       200:
 *         description: Photo updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Plant'
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/:id/photo', updatePlantPhoto);
/**
 * @openapi
 * /api/plants/{id}:
 *   put:
 *     summary: Update a plant
 *     description: Send only changed fields. Null wateringOverrideDays restores automatic timing.
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               type: { type: string }
 *               location: { type: string }
 *               potSize: { type: string }
 *               lightLevel: { type: string }
 *               lightSource: { type: string, enum: [window, mixed, grow], nullable: true }
 *               growLightHours: { type: number, minimum: 0, maximum: 24, nullable: true }
 *               soilMix: { type: string, enum: [fast, retentive], nullable: true }
 *               notes: { type: string, nullable: true }
 *               wateringOverrideDays: { type: integer, minimum: 1, maximum: 90, nullable: true }
 *               measuredLightData: { type: object }
 *     responses:
 *       200:
 *         description: Plant updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Plant'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/:id', validate(updatePlantSchema), updatePlant);
/**
 * @openapi
 * /api/plants/{id}:
 *   delete:
 *     summary: Delete a plant
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     responses:
 *       200:
 *         description: Plant deleted successfully
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id', deletePlant);
/**
 * @openapi
 * /api/plants/{id}/water:
 *   post:
 *     summary: Record a confirmed watering once per Eastern calendar day
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               wateredAt:
 *                 type: string
 *                 description: YYYY-MM-DD or ISO datetime with offset. Defaults to now. Future dates are rejected.
 *               notes: { type: string, maxLength: 500 }
 *     responses:
 *       200:
 *         description: Latest schedule and whether a watering was already present
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 alreadyLogged: { type: boolean }
 *                 plant: { $ref: '#/components/schemas/Plant' }
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:id/water', validate(waterPlantSchema), waterPlant);

/**
 * @openapi
 * /api/plants/{id}/moisture:
 *   post:
 *     summary: Record one observation on an owned plant without logging water
 *     description: The plant detail includes moistureReadings in reverse observation order. The list omits them.
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MoistureObservation'
 *     responses:
 *       201:
 *         description: Saved reading with its unit and the updated plant schedule
 *       400:
 *         description: Invalid observation or future timestamp
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Plant not found
 */
router.post('/:id/moisture', validate(moistureSchema), addMoistureReading);
/**
 * @openapi
 * /api/plants/{id}/watering/{logId}:
 *   delete:
 *     summary: Delete a watering log entry
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *       - in: path
 *         name: logId
 *         required: true
 *         schema:
 *           type: string
 *         description: Watering log entry ID
 *     responses:
 *       200:
 *         description: Watering log deleted successfully
 *       404:
 *         description: Watering log not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id/watering/:logId', deleteWateringLog);
/**
 * @openapi
 * /api/plants/{id}/analyze:
 *   post:
 *     summary: Analyze plant health using AI (max 5 per plant per day)
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Plant image for health analysis
 *     responses:
 *       200:
 *         description: Health analysis result
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheck'
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Daily analysis limit reached
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:id/analyze', analyzeHealth);
/**
 * @openapi
 * /api/plants/{id}/apply-watering-suggestion:
 *   post:
 *     summary: Apply an AI-recommended base watering frequency from a health check
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - suggestedFrequency
 *             properties:
 *               suggestedFrequency:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 90
 *     responses:
 *       200:
 *         description: Watering schedule updated (or unchanged if already at this base)
 *       400:
 *         description: Invalid suggestedFrequency
 *       404:
 *         description: Plant not found
 */
router.post('/:id/apply-watering-suggestion', applyWateringSuggestion);
/**
 * @openapi
 * /api/plants/{id}/growth-photos:
 *   get:
 *     summary: Get growth photos for a plant
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     responses:
 *       200:
 *         description: List of growth photos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   url:
 *                     type: string
 *                   note:
 *                     type: string
 *                   takenAt:
 *                     type: string
 *                     format: date-time
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/growth-photos', getGrowthPhotos);
/**
 * @openapi
 * /api/plants/{id}/growth-photos:
 *   post:
 *     summary: Add a growth photo to a plant
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - image
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Growth photo image file
 *               note:
 *                 type: string
 *                 description: Optional note about the growth photo
 *               takenAt:
 *                 type: string
 *                 format: date-time
 *                 description: When the photo was taken
 *     responses:
 *       201:
 *         description: Growth photo added successfully
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       404:
 *         description: Plant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:id/growth-photos', validate(growthPhotoSchema), addGrowthPhoto);
/**
 * @openapi
 * /api/plants/{id}/growth-photos/{photoId}:
 *   delete:
 *     summary: Delete a growth photo
 *     tags: [Plants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Plant ID
 *       - in: path
 *         name: photoId
 *         required: true
 *         schema:
 *           type: string
 *         description: Growth photo ID
 *     responses:
 *       200:
 *         description: Growth photo deleted successfully
 *       404:
 *         description: Growth photo not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id/growth-photos/:photoId', deleteGrowthPhoto);

export default router;
