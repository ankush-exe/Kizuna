import { Router } from 'express';
import { login, me, register, updateProfile } from '../controllers/authController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { loginSchema, profileUpdateSchema, registerSchema } from '../validators/authValidator.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/register', validate(registerSchema), asyncHandler(register));
router.post('/login', validate(loginSchema), asyncHandler(login));
router.get('/me', authMiddleware, asyncHandler(me));
router.patch('/me', authMiddleware, validate(profileUpdateSchema), asyncHandler(updateProfile));

export default router;
