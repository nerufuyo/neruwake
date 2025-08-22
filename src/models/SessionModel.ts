/**
 * Session model representing a daily coding session
 */

import { Session, ActivityEvent, ActivityType } from './types';
import { generateUUID } from '../utils/helpers';

export class SessionModel implements Session {
  public readonly id: string;
  public readonly userId: string;
  public readonly date: string;
  public wakeUpTime?: Date;
  public totalActiveTime: number = 0;
  public readonly createdAt: Date;

  private activities: ActivityEvent[] = [];
  private isActive: boolean = false;
  private lastActivityTime?: Date;

  constructor(userId: string, date?: string) {
    this.id = generateUUID();
    this.userId = userId;
    this.date = date || new Date().toISOString().split('T')[0];
    this.createdAt = new Date();
  }

  /**
   * Start the session and record wake-up time
   */
  public start(): void {
    if (!this.wakeUpTime) {
      this.wakeUpTime = new Date();
    }
    this.isActive = true;
    this.addActivity(ActivityType.SESSION_START);
  }

  /**
   * End the session
   */
  public end(): void {
    this.isActive = false;
    this.addActivity(ActivityType.SESSION_END);
    this.calculateTotalActiveTime();
  }

  /**
   * Record an activity event
   */
  public recordActivity(type: ActivityType, fileName?: string, language?: string): void {
    if (this.isActive) {
      this.addActivity(type, fileName, language);
      this.lastActivityTime = new Date();
    }
  }

  /**
   * Check if session is currently active
   */
  public getIsActive(): boolean {
    return this.isActive;
  }

  /**
   * Get all recorded activities
   */
  public getActivities(): ActivityEvent[] {
    return [...this.activities];
  }

  /**
   * Get session duration in minutes
   */
  public getDuration(): number {
    if (!this.wakeUpTime) {
      return 0;
    }
    const endTime = this.lastActivityTime || new Date();
    return Math.floor((endTime.getTime() - this.wakeUpTime.getTime()) / 60000);
  }

  /**
   * Convert to plain object for storage
   */
  public toJSON(): Session {
    return {
      id: this.id,
      userId: this.userId,
      date: this.date,
      wakeUpTime: this.wakeUpTime,
      totalActiveTime: this.totalActiveTime,
      createdAt: this.createdAt
    };
  }

  private addActivity(type: ActivityType, fileName?: string, language?: string): void {
    const activity: ActivityEvent = {
      timestamp: new Date(),
      type,
      fileName,
      language
    };
    this.activities.push(activity);
  }

  private calculateTotalActiveTime(): void {
    if (this.activities.length < 2) {
      return;
    }

    let totalTime = 0;
    let lastActiveTime: Date | null = null;

    for (const activity of this.activities) {
      if (activity.type === ActivityType.IDLE_START) {
        if (lastActiveTime) {
          totalTime += activity.timestamp.getTime() - lastActiveTime.getTime();
          lastActiveTime = null;
        }
      } else if (activity.type === ActivityType.IDLE_END || 
                 activity.type === ActivityType.FILE_EDIT ||
                 activity.type === ActivityType.SESSION_START) {
        lastActiveTime = activity.timestamp;
      }
    }

    // Add time from last activity to session end
    if (lastActiveTime) {
      const endTime = this.activities[this.activities.length - 1].timestamp;
      totalTime += endTime.getTime() - lastActiveTime.getTime();
    }

    this.totalActiveTime = Math.floor(totalTime / 60000); // Convert to minutes
  }
}
