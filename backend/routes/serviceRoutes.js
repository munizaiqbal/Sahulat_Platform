import { Router } from 'express';
import {
  listServices,
  getServiceDetail,
  listVerifiedProviders,
  listPoliciesFaq,
} from '../controllers/serviceController.js';
import { requireDb } from '../middleware/auth.js';

const router = Router();

router.get('/', requireDb, listServices);
router.get('/providers/verified', requireDb, listVerifiedProviders);
router.get('/policies', requireDb, listPoliciesFaq);
router.get('/:id', requireDb, getServiceDetail);

export default router;
