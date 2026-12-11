import { Router } from 'express';
import { deleteMyAccount, updateMyName } from '../controllers/userController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { profileUpdateSchema } from '../validators/authValidator.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.patch('/me', authMiddleware, validate(profileUpdateSchema), asyncHandler(updateMyName));
router.delete('/me', authMiddleware, asyncHandler(deleteMyAccount));

export default router;
