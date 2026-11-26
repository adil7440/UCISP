import { Notice } from '../models/Notice.js';
import { StudyGroup } from '../models/StudyGroup.js';
import { GroupMembership } from '../models/GroupMembership.js';
import { GroupMessage } from '../models/GroupMessage.js';
import { Notification } from '../models/Notification.js';
import { searchEngine } from '../engines/daa/searchEngine.js';

// Homepage statistics computed dynamically from real database records
export const getDashboardStats = async (req, res, next) => {
  try {
    const user = req.user;
    const now = new Date();

    // 1. Total active notices
    const activeNoticesCount = await Notice.countDocuments({
      status: 'PUBLISHED',
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gte: now } },
      ],
    });

    // 2. Number of academic groups available to this user
    let availableGroupsCount = 0;
    let userGroupIds = [];

    if (user.role === 'STUDENT') {
      const memberships = await GroupMembership.find({ studentId: user._id, isActive: true }).lean();
      userGroupIds = memberships.map(m => m.groupId);
      availableGroupsCount = await StudyGroup.countDocuments({ _id: { $in: userGroupIds }, isActive: true });
    } else if (user.role === 'FACULTY') {
      availableGroupsCount = await StudyGroup.countDocuments({ facultyId: user._id, isActive: true });
      const myGroups = await StudyGroup.find({ facultyId: user._id, isActive: true }).select('_id').lean();
      userGroupIds = myGroups.map(g => g._id);
    } else if (user.role === 'ADMIN') {
      availableGroupsCount = await StudyGroup.countDocuments({ isActive: true });
      const allGroups = await StudyGroup.find({ isActive: true }).select('_id').lean();
      userGroupIds = allGroups.map(g => g._id);
    }

    // 3. Recently published notices (top 4 active notices)
    const recentNotices = await Notice.find({
      status: 'PUBLISHED',
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gte: now } },
      ],
    })
      .select('title category department priority isPinned publishedAt')
      .sort({ isPinned: -1, priority: 1, publishedAt: -1 })
      .limit(4)
      .lean();

    // 4. Recently shared study materials across accessible groups
    const recentMaterials = await GroupMessage.find({
      messageType: 'FILE',
      groupId: { $in: userGroupIds },
    })
      .populate('groupId', 'groupName subjectName')
      .populate('senderId', 'name designation')
      .sort({ createdAt: -1 })
      .limit(4)
      .lean();

    // 5. Unread notification count for this user
    const unreadNotificationsCount = await Notification.countDocuments({
      userId: user._id,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      stats: {
        activeNoticesCount,
        availableGroupsCount,
        unreadNotificationsCount,
        recentNotices,
        recentMaterials,
      },
    });
  } catch (err) {
    next(err);
  }
};

// DAA Engine Search API
export const unifiedSearch = async (req, res, next) => {
  try {
    const { q, type } = req.query;

    if (!q || !q.trim()) {
      return res.status(200).json({ success: true, results: [] });
    }

    const results = searchEngine.search(q.trim(), type || null, 20);

    return res.status(200).json({
      success: true,
      query: q.trim(),
      count: results.length,
      engine: 'DAA Inverted Index with TF-IDF Relevance Ranking',
      results,
    });
  } catch (err) {
    next(err);
  }
};

// DAA Engine Autocomplete API
export const searchAutocomplete = async (req, res, next) => {
  try {
    const { prefix } = req.query;

    if (!prefix || !prefix.trim()) {
      return res.status(200).json({ success: true, suggestions: [] });
    }

    const suggestions = searchEngine.autocomplete(prefix.trim(), 8);

    return res.status(200).json({
      success: true,
      prefix: prefix.trim(),
      engine: 'DAA Trie Autocomplete',
      suggestions,
    });
  } catch (err) {
    next(err);
  }
};

