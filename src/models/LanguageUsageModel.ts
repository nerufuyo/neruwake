/**
 * Language usage model for tracking programming language statistics
 */

import { LanguageUsage } from './types';
import { generateUUID } from '../utils/helpers';

export class LanguageUsageModel implements LanguageUsage {
  public readonly id: string;
  public readonly sessionId: string;
  public readonly language: string;
  public timeSpent: number = 0;
  public fileCount: number = 0;
  public readonly createdAt: Date;

  private fileNames: Set<string> = new Set();
  private lastStartTime?: Date;

  constructor(sessionId: string, language: string) {
    this.id = generateUUID();
    this.sessionId = sessionId;
    this.language = language;
    this.createdAt = new Date();
  }

  /**
   * Start tracking time for this language
   */
  public startTracking(): void {
    this.lastStartTime = new Date();
  }

  /**
   * Stop tracking time and add to total
   */
  public stopTracking(): void {
    if (this.lastStartTime) {
      const duration = new Date().getTime() - this.lastStartTime.getTime();
      this.timeSpent += Math.floor(duration / 60000); // Convert to minutes
      this.lastStartTime = undefined;
    }
  }

  /**
   * Record a file being worked on
   */
  public addFile(fileName: string): void {
    if (!this.fileNames.has(fileName)) {
      this.fileNames.add(fileName);
      this.fileCount = this.fileNames.size;
    }
  }

  /**
   * Get the percentage of total session time for this language
   */
  public getPercentage(totalSessionTime: number): number {
    if (totalSessionTime === 0) {
      return 0;
    }
    return Math.round((this.timeSpent / totalSessionTime) * 100);
  }

  /**
   * Check if currently tracking time
   */
  public isTracking(): boolean {
    return this.lastStartTime !== undefined;
  }

  /**
   * Get all unique file names for this language
   */
  public getFileNames(): string[] {
    return Array.from(this.fileNames);
  }

  /**
   * Convert to plain object for storage
   */
  public toJSON(): LanguageUsage {
    return {
      id: this.id,
      sessionId: this.sessionId,
      language: this.language,
      timeSpent: this.timeSpent,
      fileCount: this.fileCount,
      createdAt: this.createdAt
    };
  }

  /**
   * Create from stored data
   */
  public static fromJSON(data: LanguageUsage): LanguageUsageModel {
    const model = new LanguageUsageModel(data.sessionId, data.language);
    Object.assign(model, data);
    return model;
  }
}
