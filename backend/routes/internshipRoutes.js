import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createInternship, deleteInternship, getInternship, listInternships, updateInternship,
} from '../controllers/internshipController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { optionalAuthMiddleware } from '../middlewares/optionalAuthMiddleware.js';
import { roleMiddleware } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import {
  createInternshipSchema, internshipIdSchema, internshipQuerySchema, updateInternshipSchema,
} from '../validators/internshipValidator.js';

const router = Router();

router.get('/', optionalAuthMiddleware, validate(internshipQuerySchema, 'query'), asyncHandler(listInternships));
router.get('/:id', optionalAuthMiddleware, validate(internshipIdSchema, 'params'), asyncHandler(getInternship));
router.post('/', authMiddleware, roleMiddleware('admin'), validate(createInternshipSchema), asyncHandler(createInternship));
router.put('/:id', authMiddleware, roleMiddleware('admin'), validate(internshipIdSchema, 'params'), validate(updateInternshipSchema), asyncHandler(updateInternship));
router.delete('/:id', authMiddleware, roleMiddleware('admin'), validate(internshipIdSchema, 'params'), asyncHandler(deleteInternship));

export default router;
