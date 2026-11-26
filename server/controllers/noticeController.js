import { Notice } from '../models/Notice.js';
import { searchEngine } from '../engines/daa/searchEngine.js';
import { taskScheduler } from '../engines/os/taskScheduler.js';
import { webEngine } from '../engines/web/webEngine.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';

// Get notices with filters, search, pagination, and pinned ordering
export const getNotices = async (req, res, next) => {
  try {
    const {
      category,
      department,
      priority,
      status = 'PUBLISHED',
      search,
      page = 1,
      limit = 10,
      includeExpired = 'false',
    } = req.query;

    const query = {};

    // By default, filter out expired notices for active views
    if (includeExpired !== 'true' && status === 'PUBLISHED') {
      query.status = 'PUBLISHED';
      query.$or = [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gte: new Date() } },
      ];
    } else if (status && status !== 'ALL') {
      query.status = status;
    }

    if (category && category !== 'All Categories' && category !== 'ALL') {
      query.category = category;
    }

    if (department && department !== 'All Departments' && department !== 'All') {
      query.department = { $in: [department, 'All'] };
    }

    if (priority && priority !== 'All') {
      query.priority = priority;
    }

    // Keyword search using regex if not using DAA engine
    if (search && search.trim()) {
      const cleanSearch = search.trim();
      query.$or = [
        { title: { $regex: cleanSearch, $options: 'i' } },
        { description: { $regex: cleanSearch, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await Notice.countDocuments(query);
    const notices = await Notice.find(query)
      .populate('createdBy', 'name email role')
      .sort({ isPinned: -1, priority: 1, publishedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    return res.status(200).json({
      success: true,
      count: notices.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum),
      currentPage: pageNum,
      notices,
    });
  } catch (err) {
    next(err);
  }
};

// Get single notice details
export const getNoticeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const notice = await Notice.findById(id).populate('createdBy', 'name email role designation');

    if (!notice) {
      return res.status(404).json({
        success: false,
        message: 'Notice not found.',
      });
    }

    // Increment view count asynchronously
    notice.viewsCount = (notice.viewsCount || 0) + 1;
    await notice.save();

    return res.status(200).json({
      success: true,
      notice,
    });
  } catch (err) {
    next(err);
  }
};

// Create notice (Admin only)
export const createNotice = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      department = 'All',
      priority = 'Normal',
      isPinned = false,
      publishedAt = new Date(),
      expiresAt,
      status = 'PUBLISHED',
      attachments = [],
    } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and category are required.',
      });
    }

    const notice = await Notice.create({
      title,
      description,
      category,
      department,
      priority,
      isPinned: Boolean(isPinned),
      publishedAt: publishedAt || new Date(),
      expiresAt: expiresAt || null,
      status,
      attachments,
      createdBy: req.user._id,
    });

    // 1. Index in DAA Engine
    if (notice.status === 'PUBLISHED') {
      searchEngine.indexNotice(notice);
    }

    // 2. Schedule OS background task to broadcast notifications
    await taskScheduler.enqueue('DISPATCH_NOTICE_NOTIFICATIONS', {
      noticeId: notice._id,
      title: notice.title,
      category: notice.category,
      priority: notice.priority,
      department: notice.department,
    }, notice.priority === 'High Priority' ? 1 : 2);

    // 3. Real-time announcement broadcast
    webEngine.broadcast('NEW_NOTICE_PUBLISHED', {
      id: notice._id,
      title: notice.title,
      category: notice.category,
      priority: notice.priority,
      isPinned: notice.isPinned,
    });

    // 4. Audit log
    await dbmsEngine.logAudit(req.user._id, req.user.role, 'CREATE_NOTICE', 'Notice', notice._id, { title }, req.ip);

    return res.status(201).json({
      success: true,
      message: 'Notice created and published successfully.',
      notice,
    });
  } catch (err) {
    next(err);
  }
};

// Update notice (Admin only)
export const updateNotice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const notice = await Notice.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!notice) {
      return res.status(404).json({
        success: false,
        message: 'Notice not found.',
      });
    }

    // Refresh in DAA search engine
    if (notice.status === 'PUBLISHED') {
      searchEngine.indexNotice(notice);
    } else {
      searchEngine.removeNotice(notice._id);
    }

    await dbmsEngine.logAudit(req.user._id, req.user.role, 'UPDATE_NOTICE', 'Notice', notice._id, updates, req.ip);

    return res.status(200).json({
      success: true,
      message: 'Notice updated successfully.',
      notice,
    });
  } catch (err) {
    next(err);
  }
};

// Delete notice (Admin only)
export const deleteNotice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const notice = await Notice.findByIdAndDelete(id);

    if (!notice) {
      return res.status(404).json({
        success: false,
        message: 'Notice not found.',
      });
    }

    // Remove from DAA search engine
    searchEngine.removeNotice(id);

    await dbmsEngine.logAudit(req.user._id, req.user.role, 'DELETE_NOTICE', 'Notice', id, { title: notice.title }, req.ip);

    return res.status(200).json({
      success: true,
      message: 'Notice deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// Upload notice attachment
export const uploadNoticeAttachment = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded.',
      });
    }

    const attachment = {
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: req.file.path,
      url: `/api/files/download-raw/${req.file.filename}?name=${encodeURIComponent(req.file.originalname)}`,
    };

    return res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      attachment,
    });
  } catch (err) {
    next(err);
  }
};

