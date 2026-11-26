import mongoose from 'mongoose';
import { User } from '../../models/User.js';
import { Notice } from '../../models/Notice.js';
import { StudyGroup } from '../../models/StudyGroup.js';
import { GroupMembership } from '../../models/GroupMembership.js';
import { GroupMessage } from '../../models/GroupMessage.js';
import { FileMetadata } from '../../models/FileMetadata.js';
import { AuditLog } from '../../models/AuditLog.js';

class DBMSEngine {
  // Execute a unit of work inside a MongoDB transaction if replica set is enabled;
  // gracefully falls back to direct execution on standalone MongoDB environments
  async withTransaction(workFn) {
    let session = null;
    try {
      session = await mongoose.startSession();
      session.startTransaction();
      const result = await workFn(session);
      await session.commitTransaction();
      return result;
    } catch (err) {
      if (session && session.inTransaction()) {
        await session.abortTransaction();
      }
      // If transactions are not supported on this MongoDB instance (standalone), run non-transactionally
      if (err.message && (err.message.includes('Transaction numbers are only allowed') || err.message.includes('replica set'))) {
        console.warn('[DBMS Engine] Replica set transaction unsupported in this environment. Falling back to non-transactional execution.');
        return await workFn(null);
      }
      throw err;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  }

  // Referential Integrity verification: scans for dangling pointers / orphan records
  async verifyReferentialIntegrity() {
    const report = {
      timestamp: new Date(),
      status: 'HEALTHY',
      issues: [],
      stats: {},
    };

    try {
      // 1. Check for StudyGroups referencing non-existent faculty
      const groups = await StudyGroup.find().lean();
      for (const group of groups) {
        const facultyExists = await User.exists({ _id: group.facultyId, role: 'FACULTY' });
        if (!facultyExists) {
          report.issues.push(`StudyGroup [${group.groupName} (${group._id})] references non-existent faculty ID: ${group.facultyId}`);
        }
      }

      // 2. Check for GroupMemberships referencing non-existent groups or students
      const memberships = await GroupMembership.find().lean();
      for (const mem of memberships) {
        const groupExists = await StudyGroup.exists({ _id: mem.groupId });
        if (!groupExists) {
          report.issues.push(`GroupMembership [${mem._id}] points to deleted StudyGroup: ${mem.groupId}`);
        }
        const studentExists = await User.exists({ _id: mem.studentId });
        if (!studentExists) {
          report.issues.push(`GroupMembership [${mem._id}] points to non-existent student: ${mem.studentId}`);
        }
      }

      // 3. Check for GroupMessages referencing non-existent groups
      const messageSample = await GroupMessage.find().limit(200).lean();
      for (const msg of messageSample) {
        const groupExists = await StudyGroup.exists({ _id: msg.groupId });
        if (!groupExists) {
          report.issues.push(`GroupMessage [${msg._id}] references deleted StudyGroup: ${msg.groupId}`);
        }
      }

      report.stats = {
        totalUsers: await User.countDocuments(),
        totalNotices: await Notice.countDocuments(),
        totalStudyGroups: await StudyGroup.countDocuments(),
        totalMemberships: await GroupMembership.countDocuments(),
        totalMessages: await GroupMessage.countDocuments(),
        totalFiles: await FileMetadata.countDocuments(),
      };

      if (report.issues.length > 0) {
        report.status = 'WARNING';
      }

      return report;
    } catch (err) {
      report.status = 'ERROR';
      report.error = err.message;
      return report;
    }
  }

  // System Audit Logging
  async logAudit(userId, userRole, action, targetEntity, targetId, details = {}, ip = '') {
    try {
      return await AuditLog.create({
        userId,
        userRole,
        action,
        targetEntity,
        targetId,
        details,
        ipAddress: ip,
      });
    } catch (err) {
      console.error('[DBMS Engine] Audit log write failed:', err.message);
    }
  }

  // Database stats and index verification
  async getDatabaseHealth() {
    const isConnected = mongoose.connection.readyState === 1;
    const collections = Object.keys(mongoose.connection.collections);
    const collectionStats = {};

    if (isConnected) {
      for (const colName of collections) {
        try {
          const count = await mongoose.connection.collections[colName].countDocuments();
          collectionStats[colName] = { count };
        } catch {
          collectionStats[colName] = { count: 0 };
        }
      }
    }

    return {
      status: isConnected ? 'CONNECTED' : 'DISCONNECTED',
      databaseName: mongoose.connection.name,
      host: mongoose.connection.host,
      readyState: mongoose.connection.readyState,
      collections: collectionStats,
      timestamp: new Date(),
    };
  }
}

export const dbmsEngine = new DBMSEngine();

