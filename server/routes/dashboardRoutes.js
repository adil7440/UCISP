import express from 'express';
import {
  getDashboardStats,
  unifiedSearch,
  searchAutocomplete,
} from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/stats', authenticate, getDashboardStats);
router.get('/search', authenticate, unifiedSearch);
router.get('/search/autocomplete', authenticate, searchAutocomplete);

export default router;

