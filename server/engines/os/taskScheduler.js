import { TaskJob } from '../../models/TaskJob.js';
import crypto from 'crypto';

class TaskScheduler {
  constructor() {
    this.workerId = `worker-${process.pid}-${crypto.randomBytes(3).toString('hex')}`;
    this.isRunning = false;
    this.pollIntervalMs = 2500;
    this.maxConcurrent = 3;
    this.activeTasksCount = 0;
    this.handlers = new Map();
    this.timer = null;
    this.stats = {
      tasksProcessed: 0,
      tasksSucceeded: 0,
      tasksFailed: 0,
      avgWaitTimeMs: 0,
    };
  }

  // Register task handler for specific job type
  registerHandler(jobType, handlerFn) {
    this.handlers.set(jobType, handlerFn);
    console.log(`[OS Engine] Registered task handler for job type: ${jobType}`);
  }

  // Enqueue a new background task (FCFS within same priority, Priority Scheduling overall)
  async enqueue(type, payload = {}, priority = 2) {
    const jobId = `job_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const job = await TaskJob.create({
      jobId,
      type,
      priority, // 1: High, 2: Normal, 3: Low
      payload,
      status: 'PENDING',
      scheduledAt: new Date(),
    });

    console.log(`[OS Engine] Enqueued task [${jobId}] type=${type} priority=${priority}`);
    // Immediately attempt processing if idle capacity
    this.tick();
    return job;
  }

  // Atomic task claiming using MongoDB findOneAndUpdate (prevents race conditions)
  async claimNextTask() {
    const now = new Date();
    // Scheduling policy: 'priority' (default) sorts by priority first then FCFS; 'fcfs' sorts purely by scheduledAt
    const policy = (process.env.SCHEDULER_POLICY || 'priority').toLowerCase();
    const sortCriteria = policy === 'fcfs'
      ? { scheduledAt: 1 }
      : { priority: 1, scheduledAt: 1 };

    const claimed = await TaskJob.findOneAndUpdate(
      {
        status: 'PENDING',
        scheduledAt: { $lte: now },
      },
      {
        $set: {
          status: 'RUNNING',
          claimedAt: now,
          claimedBy: this.workerId,
        },
      },
      {
        sort: sortCriteria,
        new: true,
      }
    );
    return claimed;
  }

  async processTask(job) {
    this.activeTasksCount++;
    const startTime = Date.now();
    const waitTime = startTime - new Date(job.scheduledAt).getTime();

    const handler = this.handlers.get(job.type);
    if (!handler) {
      console.warn(`[OS Engine] No handler registered for job type: ${job.type}`);
      job.status = 'FAILED';
      job.error = `No handler for ${job.type}`;
      job.executionTimeMs = Date.now() - startTime;
      await job.save();
      this.activeTasksCount--;
      this.stats.tasksFailed++;
      return;
    }

    try {
      console.log(`[OS Engine] Executing task [${job.jobId}] (${job.type}) by ${this.workerId}`);
      const result = await handler(job.payload);
      
      job.status = 'COMPLETED';
      job.result = result || { success: true };
      job.executionTimeMs = Date.now() - startTime;
      await job.save();

      this.stats.tasksProcessed++;
      this.stats.tasksSucceeded++;
      this.stats.avgWaitTimeMs = (this.stats.avgWaitTimeMs + waitTime) / 2;
      console.log(`[OS Engine] Completed task [${job.jobId}] in ${job.executionTimeMs}ms`);
    } catch (err) {
      console.error(`[OS Engine] Task [${job.jobId}] failed:`, err.message);
      job.retryCount += 1;
      if (job.retryCount < job.maxRetries) {
        job.status = 'PENDING';
        job.scheduledAt = new Date(Date.now() + job.retryCount * 3000); // Exponential-like backoff
        job.error = `Attempt ${job.retryCount} failed: ${err.message}`;
        console.log(`[OS Engine] Task [${job.jobId}] rescheduled for retry ${job.retryCount}/${job.maxRetries}`);
      } else {
        job.status = 'FAILED';
        job.error = `Max retries exceeded: ${err.message}`;
        this.stats.tasksFailed++;
      }
      job.executionTimeMs = Date.now() - startTime;
      await job.save();
    } finally {
      this.activeTasksCount--;
      // Trigger tick to see if more tasks are queued
      this.tick();
    }
  }

  async tick() {
    if (!this.isRunning) return;
    if (this.activeTasksCount >= this.maxConcurrent) return;

    try {
      const task = await this.claimNextTask();
      if (task) {
        // Fire and process asynchronously
        this.processTask(task);
        // If we still have capacity, check for another task immediately
        if (this.activeTasksCount < this.maxConcurrent) {
          this.tick();
        }
      }
    } catch (err) {
      console.error('[OS Engine] Error claiming task in scheduler tick:', err);
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log(`[OS Engine] Scheduler started. Worker: ${this.workerId}, Concurrency: ${this.maxConcurrent}`);
    this.timer = setInterval(() => this.tick(), this.pollIntervalMs);
  }

  stop() {
    this.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('[OS Engine] Scheduler stopped');
  }

  async getMetrics() {
    const pendingCount = await TaskJob.countDocuments({ status: 'PENDING' });
    const runningCount = await TaskJob.countDocuments({ status: 'RUNNING' });
    const completedCount = await TaskJob.countDocuments({ status: 'COMPLETED' });
    const failedCount = await TaskJob.countDocuments({ status: 'FAILED' });

    const recentJobs = await TaskJob.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return {
      workerId: this.workerId,
      maxConcurrent: this.maxConcurrent,
      activeTasks: this.activeTasksCount,
      metrics: {
        pending: pendingCount,
        running: runningCount,
        completed: completedCount,
        failed: failedCount,
        ...this.stats,
      },
      recentJobs,
    };
  }
}

export const taskScheduler = new TaskScheduler();

