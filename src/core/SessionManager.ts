/**
 * Session manager for tracking coding sessions
 */

import { SessionModel } from '../models/SessionModel';
import { LanguageUsageModel } from '../models/LanguageUsageModel';
import { ActivityType } from '../models/types';
import { getCurrentDate, getFileExtension, getLanguageFromExtension } from '../utils/helpers';
import { Logger } from '../utils/Logger';

export class SessionManager {
  private static instance: SessionManager;
  private currentSession: SessionModel | null = null;
  private languageTrackers: Map<string, LanguageUsageModel> = new Map();
  private logger: Logger;
  private isTracking: boolean = false;
  private idleTimeoutId: any = null;
  private readonly IDLE_TIMEOUT_MS = 300000; // 5 minutes

  private constructor() {
    this.logger = Logger.getInstance();
    this.logger.setContext('SessionManager');
  }

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  /**
   * Start a new coding session
   */
  public startSession(userId: string): SessionModel {
    this.logger.info('Starting new coding session');
    
    if (this.currentSession && this.currentSession.getIsActive()) {
      this.logger.warn('Session already active, ending previous session');
      this.endSession();
    }

    this.currentSession = new SessionModel(userId, getCurrentDate());
    this.currentSession.start();
    this.isTracking = true;
    this.languageTrackers.clear();

    this.logger.info(`Session started with ID: ${this.currentSession.id}`);
    return this.currentSession;
  }

  /**
   * End the current coding session
   */
  public endSession(): SessionModel | null {
    if (!this.currentSession) {
      this.logger.warn('No active session to end');
      return null;
    }

    this.logger.info('Ending coding session');
    
    // Stop all language trackers
    this.languageTrackers.forEach(tracker => {
      if (tracker.isTracking()) {
        tracker.stopTracking();
      }
    });

    this.currentSession.end();
    this.isTracking = false;
    this.clearIdleTimeout();

    const session = this.currentSession;
    this.currentSession = null;
    
    this.logger.info(`Session ended. Duration: ${session.getDuration()} minutes`);
    return session;
  }

  /**
   * Record file activity
   */
  public recordFileActivity(filePath: string, activityType: ActivityType): void {
    if (!this.isTracking || !this.currentSession) {
      return;
    }

    const extension = getFileExtension(filePath);
    const language = getLanguageFromExtension(extension);

    this.currentSession.recordActivity(activityType, filePath, language);
    this.updateLanguageTracking(language, filePath);
    this.resetIdleTimer();

    this.logger.debug(`Recorded ${activityType} for ${language} file: ${filePath}`);
  }

  /**
   * Get current session
   */
  public getCurrentSession(): SessionModel | null {
    return this.currentSession;
  }

  /**
   * Get language usage for current session
   */
  public getLanguageUsage(): LanguageUsageModel[] {
    return Array.from(this.languageTrackers.values());
  }

  /**
   * Check if currently tracking
   */
  public getIsTracking(): boolean {
    return this.isTracking;
  }

  /**
   * Pause tracking (for idle state)
   */
  public pauseTracking(): void {
    if (!this.currentSession) {
      return;
    }

    this.logger.debug('Pausing tracking due to idle state');
    this.currentSession.recordActivity(ActivityType.IDLE_START);
    
    // Stop all language trackers
    this.languageTrackers.forEach(tracker => {
      if (tracker.isTracking()) {
        tracker.stopTracking();
      }
    });
  }

  /**
   * Resume tracking (after idle state)
   */
  public resumeTracking(): void {
    if (!this.currentSession) {
      return;
    }

    this.logger.debug('Resuming tracking after idle state');
    this.currentSession.recordActivity(ActivityType.IDLE_END);
    this.resetIdleTimer();
  }

  /**
   * Get session statistics
   */
  public getSessionStatistics(): {
    totalTime: number;
    languages: Array<{ language: string; time: number; percentage: number }>;
    fileCount: number;
  } {
    if (!this.currentSession) {
      return { totalTime: 0, languages: [], fileCount: 0 };
    }

    const totalTime = this.currentSession.getDuration();
    const languages = Array.from(this.languageTrackers.values()).map(tracker => ({
      language: tracker.language,
      time: tracker.timeSpent,
      percentage: tracker.getPercentage(totalTime)
    }));

    const fileCount = new Set(
      Array.from(this.languageTrackers.values())
        .flatMap(tracker => tracker.getFileNames())
    ).size;

    return { totalTime, languages, fileCount };
  }

  private updateLanguageTracking(language: string, filePath: string): void {
    let tracker = this.languageTrackers.get(language);
    
    if (!tracker) {
      tracker = new LanguageUsageModel(this.currentSession!.id, language);
      this.languageTrackers.set(language, tracker);
    }

    tracker.addFile(filePath);
    
    if (!tracker.isTracking()) {
      // Stop other trackers
      this.languageTrackers.forEach(t => {
        if (t !== tracker && t.isTracking()) {
          t.stopTracking();
        }
      });
      
      tracker.startTracking();
    }
  }

  private resetIdleTimer(): void {
    this.clearIdleTimeout();
    
    // Simple timeout simulation - in real VSCode extension would use proper timers
    this.idleTimeoutId = Date.now() + this.IDLE_TIMEOUT_MS;
  }

  private clearIdleTimeout(): void {
    this.idleTimeoutId = null;
  }
}
