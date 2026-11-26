import express from 'express';
import {
  downloadFile,
  previewFile,
  downloadRawAttachment,
  deleteFile,
} from '../controllers/fileController.js';
import { authenticate, requireFacultyOrAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/:id/download', authenticate, downloadFile);
router.get('/:id/preview', authenticate, previewFile);
router.get('/download-raw/:filename', downloadRawAttachment);
router.delete('/:id', authenticate, requireFacultyOrAdmin, deleteFile);

export default router;

