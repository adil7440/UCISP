import express from 'express';
import {
  searchFaculty,
  getFacultyById,
  updateFacultyProfile,
  getFacultyTimetable,
  addTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
  uploadTimetableDocument,
  getFacultyAvailability,
  createFacultyAvailability,
  deleteFacultyAvailability,
  setQuickStatus,
  clearQuickStatus,
  getScheduleExceptions,
  createScheduleException,
  deleteScheduleException,
  getDailyFreeSlots,
  getMeetingSlots,
  getNextAvailableSlot,
} from '../controllers/facultyController.js';
import { authenticate, requireFacultyOrAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Public / Authenticated search and discovery
router.get('/search', authenticate, searchFaculty);
router.get('/:id', authenticate, getFacultyById);

// Timetable views & free periods
router.get('/:id/timetable', authenticate, getFacultyTimetable);
router.get('/:id/availability', authenticate, getFacultyAvailability);
router.get('/:id/availability/next', authenticate, getNextAvailableSlot);
router.get('/:id/next-available', authenticate, getNextAvailableSlot);
router.get('/:id/free-slots', authenticate, getDailyFreeSlots);
router.get('/:id/meeting-slots', authenticate, getMeetingSlots);
router.post('/:id/meeting-slots', authenticate, getMeetingSlots);
router.post('/:id/find-meeting-slots', authenticate, getMeetingSlots);
router.get('/:id/find-meeting-slots', authenticate, getMeetingSlots);
router.get('/:id/exceptions', authenticate, getScheduleExceptions);

// Faculty & Admin management endpoints
router.put('/profile', authenticate, requireFacultyOrAdmin, updateFacultyProfile);
router.put('/:id/profile', authenticate, requireFacultyOrAdmin, updateFacultyProfile);

// Timetable management
router.post('/timetable', authenticate, requireFacultyOrAdmin, addTimetableEntry);
router.post('/timetable/entry', authenticate, requireFacultyOrAdmin, addTimetableEntry);
router.put('/timetable/:id', authenticate, requireFacultyOrAdmin, updateTimetableEntry);
router.put('/timetable/entry/:id', authenticate, requireFacultyOrAdmin, updateTimetableEntry);
router.delete('/timetable/:id', authenticate, requireFacultyOrAdmin, deleteTimetableEntry);
router.delete('/timetable/entry/:id', authenticate, requireFacultyOrAdmin, deleteTimetableEntry);
router.post('/timetable/upload', authenticate, requireFacultyOrAdmin, upload.single('document'), uploadTimetableDocument);
router.post('/:id/timetable/upload', authenticate, requireFacultyOrAdmin, upload.single('document'), uploadTimetableDocument);

// Cabin availability management
router.post('/availability', authenticate, requireFacultyOrAdmin, createFacultyAvailability);
router.delete('/availability/:id', authenticate, requireFacultyOrAdmin, deleteFacultyAvailability);

// Quick status & Schedule exceptions
router.post('/quick-status', authenticate, requireFacultyOrAdmin, setQuickStatus);
router.post('/:id/quick-status', authenticate, requireFacultyOrAdmin, setQuickStatus);
router.delete('/quick-status', authenticate, requireFacultyOrAdmin, clearQuickStatus);
router.delete('/:id/quick-status', authenticate, requireFacultyOrAdmin, clearQuickStatus);
router.post('/exceptions', authenticate, requireFacultyOrAdmin, createScheduleException);
router.delete('/exceptions/:id', authenticate, requireFacultyOrAdmin, deleteScheduleException);

export default router;
