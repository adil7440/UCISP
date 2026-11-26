import express from 'express';
import {
  getDashboardStats,
  unifiedSearch,
  searchAutocomplete,
} from '../controllers/dashboardController.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/stats', authenticate, getDashboardStats);
router.get('/search', authenticate, unifiedSearch);
router.get('/autocomplete', optionalAuthenticate, searchAutocomplete);
router.get('/search/autocomplete', optionalAuthenticate, searchAutocomplete);

export default router;

