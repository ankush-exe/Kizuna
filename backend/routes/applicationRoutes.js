import { Router } from 'express';
import {
  createApplication, listAllApplications, listMyApplications, updateApplicationStatus,
} from '../controllers/applicationController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { roleMiddleware } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import {
  applicationIdSchema, applicationStatusSchema, createApplicationSchema, paginationSchema,
} from '../validators/applicationValidator.js';

const router = Router();

router.post('/', authMiddleware, roleMiddleware('student'), validate(createApplicationSchema), createApplication);
router.get('/my', authMiddleware, roleMiddleware('student'), validate(paginationSchema, 'query'), listMyApplications);
router.get('/', authMiddleware, roleMiddleware('admin'), validate(paginationSchema, 'query'), listAllApplications);
router.patch('/:id/status', authMiddleware, roleMiddleware('admin'), validate(applicationIdSchema, 'params'), validate(applicationStatusSchema), updateApplicationStatus);

export default router;
