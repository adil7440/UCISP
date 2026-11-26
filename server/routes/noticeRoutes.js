import express from 'express';
import {
  getNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
  uploadNoticeAttachment,
} from '../controllers/noticeController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.get('/', authenticate, getNotices);
router.get('/:id', authenticate, getNoticeById);

// Admin-only management endpoints
router.post('/', authenticate, requireAdmin, createNotice);
router.put('/:id', authenticate, requireAdmin, updateNotice);
router.delete('/:id', authenticate, requireAdmin, deleteNotice);
router.post('/upload', authenticate, requireAdmin, upload.single('file'), uploadNoticeAttachment);

export default router;

