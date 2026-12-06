import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { requireDb, verifyToken } from '../middleware/auth.js';

const router = Router();

router.post('/register', requireDb, register);
router.post('/login', requireDb, login);
router.get('/me', verifyToken, getMe);

export default router;
