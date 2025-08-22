/**
 * Session repository for data persistence
 */

import { Session, LanguageUsage } from '../models/types';
import { SessionModel } from '../models/SessionModel';
import { LanguageUsageModel } from '../models/LanguageUsageModel';
import { SupabaseService } from '../services/SupabaseService';
import { Logger } from '../utils/Logger';

export class SessionRepository {
  private static instance: SessionRepository;
  private supabaseService: SupabaseService;
  private logger: Logger;
  private localCache: Map<string, SessionModel> = new Map();

  private constructor() {
    this.supabaseService = SupabaseService.getInstance();
    this.logger = Logger.getInstance();
    this.logger.setContext('SessionRepository');
  }

  public static getInstance(): SessionRepository {
    if (!SessionRepository.instance) {
      SessionRepository.instance = new SessionRepository();
    }
    return SessionRepository.instance;
  }

  /**
   * Save session to persistent storage
   */
  public async saveSession(session: SessionModel): Promise<boolean> {
    try {
      this.logger.debug(`Saving session: ${session.id}`);
      
      // Save to cache first
      this.localCache.set(session.id, session);
      
      // Save to database
      const success = await this.supabaseService.saveSession(session.toJSON());
      
      if (success) {
        this.logger.info(`Session saved successfully: ${session.id}`);
      } else {
        this.logger.error(`Failed to save session to database: ${session.id}`);
      }
      
      return success;
    } catch (error) {
      this.logger.error('Error saving session', error as Error);
      return false;
    }
  }

  /**
   * Save language usage data
   */
  public async saveLanguageUsage(languageUsages: LanguageUsageModel[]): Promise<boolean> {
    try {
      this.logger.debug(`Saving language usage for ${languageUsages.length} languages`);
      
      const languageData = languageUsages.map(usage => usage.toJSON());
      const success = await this.supabaseService.saveLanguageUsage(languageData);
      
      if (success) {
        this.logger.info(`Language usage saved for ${languageUsages.length} languages`);
      }
      
      return success;
    } catch (error) {
      this.logger.error('Error saving language usage', error as Error);
      return false;
    }
  }

  /**
   * Get session by ID from cache or database
   */
  public async getSessionById(sessionId: string): Promise<SessionModel | null> {
    try {
      // Check cache first
      const cached = this.localCache.get(sessionId);
      if (cached) {
        this.logger.debug(`Retrieved session from cache: ${sessionId}`);
        return cached;
      }

      // TODO: Implement database retrieval
      this.logger.debug(`Session not found in cache: ${sessionId}`);
      return null;
    } catch (error) {
      this.logger.error('Error retrieving session', error as Error);
      return null;
    }
  }

  /**
   * Get sessions for date range
   */
  public async getSessionsByDateRange(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<Session[]> {
    try {
      this.logger.debug(`Getting sessions for user ${userId} from ${startDate} to ${endDate}`);
      
      const sessions = await this.supabaseService.getSessionsByDateRange(
        userId,
        startDate,
        endDate
      );
      
      return sessions;
    } catch (error) {
      this.logger.error('Error retrieving sessions by date range', error as Error);
      return [];
    }
  }

  /**
   * Get today's session for user
   */
  public async getTodaySession(userId: string): Promise<SessionModel | null> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Check cache first
      const cachedSession = Array.from(this.localCache.values()).find(
        session => session.userId === userId && session.date === today
      );
      
      if (cachedSession) {
        return cachedSession;
      }

      // TODO: Implement database retrieval for today's session
      return null;
    } catch (error) {
      this.logger.error('Error retrieving today session', error as Error);
      return null;
    }
  }

  /**
   * Update session in storage
   */
  public async updateSession(session: SessionModel): Promise<boolean> {
    try {
      this.logger.debug(`Updating session: ${session.id}`);
      
      // Update cache
      this.localCache.set(session.id, session);
      
      // Update in database
      const success = await this.supabaseService.saveSession(session.toJSON());
      
      return success;
    } catch (error) {
      this.logger.error('Error updating session', error as Error);
      return false;
    }
  }

  /**
   * Delete session from storage
   */
  public async deleteSession(sessionId: string): Promise<boolean> {
    try {
      this.logger.debug(`Deleting session: ${sessionId}`);
      
      // Remove from cache
      this.localCache.delete(sessionId);
      
      // TODO: Implement database deletion
      
      this.logger.info(`Session deleted: ${sessionId}`);
      return true;
    } catch (error) {
      this.logger.error('Error deleting session', error as Error);
      return false;
    }
  }

  /**
   * Get all cached sessions
   */
  public getCachedSessions(): SessionModel[] {
    return Array.from(this.localCache.values());
  }

  /**
   * Clear local cache
   */
  public clearCache(): void {
    this.localCache.clear();
    this.logger.debug('Session cache cleared');
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): {
    totalSessions: number;
    memoryUsage: number;
    oldestSession?: Date;
    newestSession?: Date;
  } {
    const sessions = Array.from(this.localCache.values());
    const dates = sessions.map(s => s.createdAt).sort();
    
    return {
      totalSessions: sessions.length,
      memoryUsage: this.estimateMemoryUsage(),
      oldestSession: dates[0],
      newestSession: dates[dates.length - 1]
    };
  }

  /**
   * Cleanup old cached sessions
   */
  public cleanupOldCache(maxAgeHours: number = 24): void {
    const cutoffTime = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
    let cleanedCount = 0;
    
    for (const [sessionId, session] of this.localCache.entries()) {
      if (session.createdAt < cutoffTime) {
        this.localCache.delete(sessionId);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      this.logger.info(`Cleaned up ${cleanedCount} old cached sessions`);
    }
  }

  private estimateMemoryUsage(): number {
    // Rough estimation of memory usage in bytes
    let totalSize = 0;
    
    for (const session of this.localCache.values()) {
      totalSize += JSON.stringify(session).length * 2; // UTF-16 encoding
    }
    
    return totalSize;
  }
}
