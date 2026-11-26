import { taskScheduler } from '../engines/os/taskScheduler.js';
import { User } from '../models/User.js';
import { GroupMembership } from '../models/GroupMembership.js';
import { Notification } from '../models/Notification.js';
import { Notice } from '../models/Notice.js';
import { webEngine } from '../engines/web/webEngine.js';

export const registerBackgroundWorkers = () => {
  // 1. Group notification dispatcher
  taskScheduler.registerHandler('DISPATCH_GROUP_NOTIFICATIONS', async (payload) => {
    const { groupId, groupName, messageId, senderName, snippet, type } = payload;

    // Find all active student members in this group
    const memberships = await GroupMembership.find({ groupId, isActive: true }).select('studentId').lean();

    const notifications = memberships.map(m => ({
      userId: m.studentId,
      groupId,
      messageId,
      type: type || 'STUDY_MATERIAL',
      title: `New Material in ${groupName}`,
      message: `${senderName}: ${snippet}`,
      link: `/study-material?group=${groupId}`,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);

      // Notify each active student via Socket.IO
      for (const m of memberships) {
        webEngine.emitToUser(m.studentId, 'NEW_NOTIFICATION', {
          title: `New Material in ${groupName}`,
          message: `${senderName}: ${snippet}`,
          groupId,
        });
      }
    }

    return { deliveredCount: notifications.length };
  });

  // 2. College Notice notification dispatcher (for high priority or circulars)
  taskScheduler.registerHandler('DISPATCH_NOTICE_NOTIFICATIONS', async (payload) => {
    const { noticeId, title, category, priority, department } = payload;

    const userQuery = { isActive: true };
    if (department && department !== 'All') {
      userQuery.$or = [{ department }, { role: 'ADMIN' }];
    }

    const targetUsers = await User.find(userQuery).select('_id').lean();

    const notifications = targetUsers.map(u => ({
      userId: u._id,
      type: 'NOTICE',
      title: `[${priority}] ${category}`,
      message: title,
      link: `/notices/${noticeId}`,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    return { targetCount: notifications.length };
  });

  // 3. Expired notices cleanup
  taskScheduler.registerHandler('CLEANUP_EXPIRED_NOTICES', async () => {
    const result = await Notice.updateMany(
      {
        status: 'PUBLISHED',
        expiresAt: { $lt: new Date() },
      },
      {
        $set: { status: 'EXPIRED' },
      }
    );
    return { modifiedCount: result.modifiedCount };
  });

  console.log('[OS Engine] Background task workers registered successfully.');
};

