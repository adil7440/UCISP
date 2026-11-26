import express from 'express';
import {
  getStudyGroups,
  getStudyGroupById,
  createStudyGroup,
  updateStudyGroup,
  deleteStudyGroup,
  searchStudents,
  getGroupMembers,
  addGroupMember,
  removeGroupMember,
  markGroupAsRead,
  getGroupByCode,
  importMembersByCode,
} from '../controllers/studyGroupController.js';
import {
  getGroupMessages,
  createGroupMessage,
  deleteGroupMessage,
} from '../controllers/messageController.js';
import { uploadStudyMaterial } from '../controllers/fileController.js';
import { authenticate, requireFacultyOrAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// General group routes
router.get('/', authenticate, getStudyGroups);
router.post('/', authenticate, requireFacultyOrAdmin, createStudyGroup);

// Student search by SRN / Name (Faculty or Admin only)
router.get('/search-students', authenticate, requireFacultyOrAdmin, searchStudents);

// Group lookup by shareable Group Code
router.get('/by-code/:code', authenticate, getGroupByCode);

// Specific group routes
router.get('/:id', authenticate, getStudyGroupById);
router.put('/:id', authenticate, requireFacultyOrAdmin, updateStudyGroup);
router.delete('/:id', authenticate, requireFacultyOrAdmin, deleteStudyGroup);

// Membership management (Mandatory SRN addition & Group Code Sync)
router.get('/:id/members', authenticate, getGroupMembers);
router.post('/:id/members', authenticate, requireFacultyOrAdmin, addGroupMember);
router.post('/:id/import-by-code', authenticate, requireFacultyOrAdmin, importMembersByCode);
router.post('/:id/import-members', authenticate, requireFacultyOrAdmin, importMembersByCode);
router.delete('/:id/members/:studentId', authenticate, requireFacultyOrAdmin, removeGroupMember);
router.put('/:id/read', authenticate, markGroupAsRead);

// Messages inside group (Faculty-only messaging enforced!)
router.get('/:id/messages', authenticate, getGroupMessages);
router.post('/:id/messages', authenticate, requireFacultyOrAdmin, createGroupMessage);
router.delete('/:id/messages/:messageId', authenticate, requireFacultyOrAdmin, deleteGroupMessage);

// File uploads inside group (Faculty-only upload enforced!)
router.post('/:id/upload', authenticate, requireFacultyOrAdmin, upload.single('file'), uploadStudyMaterial);

export default router;

