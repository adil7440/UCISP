import jwt from 'jsonwebtoken';

class WebEngine {
  constructor() {
    this.io = null;
  }

  // Attach Socket.IO instance
  attachSocketIO(ioInstance) {
    this.io = ioInstance;
    console.log('[Web Engine] Socket.IO instance attached');
  }

  // Generate signed JWT token
  generateToken(user) {
    const payload = {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      srn: user.srn,
      department: user.department,
    };
    return jwt.sign(payload, process.env.JWT_SECRET || 'ucisp_default_jwt_secret', {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
  }

  // Verify JWT token
  verifyToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'ucisp_default_jwt_secret');
    } catch {
      return null;
    }
  }

  // Emit real-time event to specific user or room
  emitToUser(userId, event, data) {
    if (this.io) {
      this.io.to(`user_${userId}`).emit(event, data);
    }
  }

  // Emit event to group channel (all members viewing this group)
  emitToGroup(groupId, event, data) {
    if (this.io) {
      this.io.to(`group_${groupId}`).emit(event, data);
    }
  }

  // Broadcast system notice or announcement to all active clients
  broadcast(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }
}

export const webEngine = new WebEngine();

