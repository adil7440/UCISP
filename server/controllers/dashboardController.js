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

// DAA Engine Autocomplete API: Smart Search Suggestions
export const searchAutocomplete = async (req, res, next) => {
  try {
    // 1. Receive user input from 'q' or 'prefix' query parameter
    const rawInput = req.query.q || req.query.prefix || '';

    // 2. Validate and normalize the input
    if (!rawInput || typeof rawInput !== 'string') {
      return res.status(200).json({
        success: true,
        suggestions: [],
      });
    }

    const cleanPrefix = rawInput.trim().toLowerCase();
    if (cleanPrefix.length === 0) {
      return res.status(200).json({
        success: true,
        suggestions: [],
      });
    }

    // 3. Call existing Trie autocomplete function in DAA Engine
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 8, 1), 15);
    const rawMatches = searchEngine.autocomplete(cleanPrefix, limit);

    // 4. Retrieve matching suggestions and compile clean string list
    const suggestionSet = new Set();

    // Collect words directly matching prefix
    for (const match of rawMatches) {
      if (match.word && typeof match.word === 'string') {
        const word = match.word.trim().toLowerCase();
        if (word.startsWith(cleanPrefix)) {
          suggestionSet.add(word);
        }
      }
      // Also collect relevant associated phrases that start with prefix
      if (Array.isArray(match.terms)) {
        for (const term of match.terms) {
          if (typeof term === 'string') {
            const cleanTerm = term.trim().toLowerCase();
            if (cleanTerm.startsWith(cleanPrefix) && cleanTerm.length <= 40) {
              suggestionSet.add(cleanTerm);
            }
          }
        }
      }
      if (suggestionSet.size >= limit) break;
    }

    // Fallback: if fewer than limit, include any match.word
    if (suggestionSet.size < limit) {
      for (const match of rawMatches) {
        if (match.word && typeof match.word === 'string') {
          suggestionSet.add(match.word.trim().toLowerCase());
        }
        if (suggestionSet.size >= limit) break;
      }
    }

    const suggestions = Array.from(suggestionSet).slice(0, limit);

    // 5. Return suggestions in JSON format
    return res.status(200).json({
      success: true,
      query: cleanPrefix,
      count: suggestions.length,
      suggestions,
    });
  } catch (err) {
    next(err);
  }
};

