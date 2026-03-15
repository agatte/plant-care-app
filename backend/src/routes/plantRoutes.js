import express from 'express';
import {
  getAllPlants,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
  waterPlant,
  analyzeHealth,
  deleteWateringLog,
  updatePlantPhoto,
  addGrowthPhoto,
  getGrowthPhotos,
  deleteGrowthPhoto,
} from '../controllers/plantController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getAllPlants);
router.get('/:id', getPlantById);
router.post('/', createPlant);
router.put('/:id/photo', updatePlantPhoto);  // MOVED BEFORE /:id route
router.put('/:id', updatePlant);
router.delete('/:id', deletePlant);
router.post('/:id/water', waterPlant);
router.delete('/:id/watering/:logId', deleteWateringLog);
router.post('/:id/analyze', analyzeHealth);
router.get('/:id/growth-photos', getGrowthPhotos);
router.post('/:id/growth-photos', addGrowthPhoto);
router.delete('/:id/growth-photos/:photoId', deleteGrowthPhoto);

export default router;
