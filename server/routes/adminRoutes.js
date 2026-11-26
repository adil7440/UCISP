import express from 'express';
import {
  getSystemMetrics,
  getUsers,
  toggleUserStatus,
  updateUserDetails,
  triggerIndexRebuild,
  extractStudentsFromImage,
  bulkRegisterStudents,
} from '../controllers/adminController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/system-stats', getSystemMetrics);
router.get('/users', getUsers);
router.put('/users/:id', updateUserDetails);
router.put('/users/:id/status', toggleUserStatus);
router.post('/rebuild-index', triggerIndexRebuild);

// OCR sheet extraction & Bulk Student Enrollment
router.post('/extract-students-ocr', upload.single('sheetImage'), extractStudentsFromImage);
router.post('/bulk-register-students', bulkRegisterStudents);

export default router;

