import express from 'express';
import {
  getEvents,
  getEventById,
  getCalendarEvents,
  checkDateConflict,
  createEvent,
  updateEvent,
  deleteEvent,
} from '../controllers/eventController.js';
import { authenticate, requireFacultyOrAdmin, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Public & Student discovery
router.get('/', authenticate, getEvents);
router.get('/calendar', authenticate, getCalendarEvents);
router.get('/check-conflict', authenticate, checkDateConflict);
router.get('/:id', authenticate, getEventById);

// Admin & Faculty event management
router.post('/', authenticate, requireFacultyOrAdmin, createEvent);
router.put('/:id', authenticate, requireFacultyOrAdmin, updateEvent);
router.delete('/:id', authenticate, requireFacultyOrAdmin, deleteEvent);

export default router;

