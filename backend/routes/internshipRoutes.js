import { Router } from 'express';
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

router.get('/', optionalAuthMiddleware, validate(internshipQuerySchema, 'query'), listInternships);
router.get('/:id', optionalAuthMiddleware, validate(internshipIdSchema, 'params'), getInternship);
router.post('/', authMiddleware, roleMiddleware('admin'), validate(createInternshipSchema), createInternship);
router.put('/:id', authMiddleware, roleMiddleware('admin'), validate(internshipIdSchema, 'params'), validate(updateInternshipSchema), updateInternship);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), validate(internshipIdSchema, 'params'), deleteInternship);

export default router;
