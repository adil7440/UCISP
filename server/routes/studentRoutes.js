import express from 'express';
import { searchStudents } from '../controllers/studyGroupController.js';
import { authenticate, requireFacultyOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/students/search?srn=STUDENT_SRN
router.get('/search', authenticate, requireFacultyOrAdmin, searchStudents);

export default router;

