import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { requireApiKey } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.get('/me', requireApiKey, AuthController.me);

export default router;
