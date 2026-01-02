import express from 'express';
import { register, login, getProfile, updateProfile, verifyEmail, resendVerification, updateNotificationSettings } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', authenticate, resendVerification);
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.put('/notification-settings', authenticate, updateNotificationSettings);

export default router;
