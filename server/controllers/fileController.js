import path from 'path';
import fs from 'fs';
import { FileMetadata } from '../models/FileMetadata.js';
import { StudyGroup } from '../models/StudyGroup.js';
import { GroupMessage } from '../models/GroupMessage.js';
import { GroupMembership } from '../models/GroupMembership.js';
import { searchEngine } from '../engines/daa/searchEngine.js';
import { webEngine } from '../engines/web/webEngine.js';
import { taskScheduler } from '../engines/os/taskScheduler.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';

// Upload academic material to study group (FACULTY or ADMIN ONLY - enforced on backend)
export const uploadStudyMaterial = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    // Strict Backend Security Check: Students cannot upload files
    if (user.role === 'STUDENT') {
      return res.status(403).json({
        success: false,
        message: 'Security Violation: Students are not permitted to upload files or resources.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file was provided in the upload request.',
      });
    }

    const group = await StudyGroup.findById(id);
    if (!group) {
      // Clean up uploaded file if group doesn't exist
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    // Verify faculty or admin role
    if (user.role !== 'ADMIN' && user.role !== 'FACULTY') {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only faculty members and administrators can share materials in this group.',
      });
    }

    // 1. Create FileMetadata record
    const fileMeta = await FileMetadata.create({
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: req.file.path,
      uploadedBy: user._id,
      groupId: group._id,
    });

    // 2. Create GroupMessage of type 'FILE'
    const message = await GroupMessage.create({
      groupId: group._id,
      senderId: user._id,
      senderRole: user.role,
      messageType: 'FILE',
      text: req.body.caption || `Uploaded: ${req.file.originalname}`,
      attachment: {
        fileId: fileMeta._id,
        originalName: fileMeta.originalName,
        storedName: fileMeta.storedName,
        mimeType: fileMeta.mimeType,
        fileSize: fileMeta.fileSize,
        url: `/api/files/${fileMeta._id}/download`,
      },
    });

    // Link messageId back to FileMetadata
    fileMeta.messageId = message._id;
    await fileMeta.save();

    // 3. Update StudyGroup activity
    group.lastActivityAt = new Date();
    group.lastMessageSnippet = `Shared document: ${fileMeta.originalName}`;
    group.lastMessageType = 'FILE';
    await group.save();

    // 4. Index file in DAA Search Engine
    searchEngine.indexFile(fileMeta);

    const populatedMessage = await GroupMessage.findById(message._id)
      .populate('senderId', 'name email designation avatar role')
      .populate('attachment.fileId')
      .lean();

    // 5. Real-time emit to active socket connections
    webEngine.emitToGroup(group._id, 'NEW_MESSAGE', populatedMessage);

    // 6. Schedule background OS task for student notifications
    await taskScheduler.enqueue('DISPATCH_GROUP_NOTIFICATIONS', {
      groupId: group._id,
      groupName: group.groupName,
      messageId: message._id,
      senderName: user.name,
      snippet: `New file shared: ${fileMeta.originalName}`,
      type: 'STUDY_MATERIAL',
    }, 1); // High priority for academic documents

    await dbmsEngine.logAudit(user._id, user.role, 'UPLOAD_FILE', 'FileMetadata', fileMeta._id, { originalName: fileMeta.originalName }, req.ip);

    return res.status(201).json({
      success: true,
      message: 'File successfully uploaded and shared with the group.',
      data: populatedMessage,
      file: fileMeta,
    });
  } catch (err) {
    next(err);
  }
};

// Authenticated File Download
export const downloadFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const fileMeta = await FileMetadata.findById(id);
    if (!fileMeta) {
      return res.status(404).json({ success: false, message: 'File record not found.' });
    }

    // Check authorization: if student, must be active member of the group
    if (user.role === 'STUDENT' && fileMeta.groupId) {
      const isMember = await GroupMembership.exists({
        groupId: fileMeta.groupId,
        studentId: user._id,
        isActive: true,
      });

      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You do not have permission to download files from this group.',
        });
      }
    }

    const filePath = path.resolve(fileMeta.storagePath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Physical file not found on server storage.',
      });
    }

    // Set download headers
    res.setHeader('Content-Type', fileMeta.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileMeta.originalName)}"`);

    return res.download(filePath, fileMeta.originalName);
  } catch (err) {
    next(err);
  }
};

// Preview supported documents (PDF, Images)
export const previewFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const fileMeta = await FileMetadata.findById(id);
    if (!fileMeta) {
      return res.status(404).json({ success: false, message: 'File record not found.' });
    }

    // Access control check
    if (user.role === 'STUDENT' && fileMeta.groupId) {
      const isMember = await GroupMembership.exists({
        groupId: fileMeta.groupId,
        studentId: user._id,
        isActive: true,
      });
      if (!isMember) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    const filePath = path.resolve(fileMeta.storagePath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on server.' });
    }

    // Set inline content-disposition for previewable types
    res.setHeader('Content-Type', fileMeta.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileMeta.originalName)}"`);

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
};

// Download raw attachment (for notice attachments)
export const downloadRawAttachment = async (req, res, next) => {
  try {
    const { filename } = req.params;
    const displayName = req.query.name || filename;

    // Prevent directory traversal attacks
    const sanitizedFilename = path.basename(filename);
    const filePath = path.resolve('uploads', sanitizedFilename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Attachment file not found.' });
    }

    return res.download(filePath, displayName);
  } catch (err) {
    next(err);
  }
};

// Delete file
export const deleteFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const fileMeta = await FileMetadata.findById(id);
    if (!fileMeta) {
      return res.status(404).json({ success: false, message: 'File not found.' });
    }

    if (user.role !== 'ADMIN' && fileMeta.uploadedBy.toString() !== user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    // Delete physical file
    if (fileMeta.storagePath && fs.existsSync(fileMeta.storagePath)) {
      try {
        fs.unlinkSync(fileMeta.storagePath);
      } catch (e) {
        console.warn('Could not delete physical file:', e.message);
      }
    }

    // Delete associated message if any
    if (fileMeta.messageId) {
      await GroupMessage.findByIdAndDelete(fileMeta.messageId);
    }

    await FileMetadata.findByIdAndDelete(id);
    searchEngine.removeFile(id);

    return res.status(200).json({
      success: true,
      message: 'File deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

