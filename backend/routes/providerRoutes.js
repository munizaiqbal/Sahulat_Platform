import { Router } from 'express';
import {
  getMyProviderProfile,
  updateMyProviderProfile,
  uploadProviderDocument,
  getDocumentAccessUrl,
  updateAvailability,
  getProviderAvailableSlots,
  reapplyForVerification,
} from '../controllers/providerController.js';
import { requireDb, verifyToken, requireRole } from '../middleware/auth.js';
import { uploadProviderDocumentMiddleware } from '../middleware/upload.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/:providerId/slots', requireDb, getProviderAvailableSlots);
router.get('/me', verifyToken, requireRole(ROLES.PROVIDER), getMyProviderProfile);
router.put('/profile', verifyToken, requireRole(ROLES.PROVIDER), updateMyProviderProfile);
router.post('/reapply', verifyToken, requireRole(ROLES.PROVIDER), reapplyForVerification);
router.post(
  '/documents',
  verifyToken,
  requireRole(ROLES.PROVIDER),
  uploadProviderDocumentMiddleware,
  uploadProviderDocument
);
router.put('/availability', verifyToken, requireRole(ROLES.PROVIDER), updateAvailability);
router.get('/:profileId/documents/:docId/url', verifyToken, getDocumentAccessUrl);

export default router;

