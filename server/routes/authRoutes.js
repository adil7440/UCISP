import express from 'express';
import {
  login,
  getMe,
  logout,
  forgotPassword,
  registerStudent,
  registerFaculty,
} from '../controllers/authController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', login);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);
router.post('/forgot-password', forgotPassword);

// Administrator-controlled account provisioning
router.post('/register-student', authenticate, requireAdmin, registerStudent);
router.post('/register-faculty', authenticate, requireAdmin, registerFaculty);

export default router;

