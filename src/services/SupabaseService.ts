/**
 * Supabase service for database operations
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Session, LanguageUsage, UserPreferences, DatabaseConfig } from '../models/types';
import { Logger } from '../utils/Logger';

export class SupabaseService {
  private static instance: SupabaseService;
  private logger: Logger;
  private config: DatabaseConfig | null = null;
  private isConnected: boolean = false;
  private supabase: SupabaseClient | null = null;

  private constructor() {
    this.logger = Logger.getInstance();
    this.logger.setContext('SupabaseService');
  }

  public static getInstance(): SupabaseService {
    if (!SupabaseService.instance) {
      SupabaseService.instance = new SupabaseService();
    }
    return SupabaseService.instance;
  }

  /**
   * Initialize Supabase connection
   */
  public async initialize(config: DatabaseConfig): Promise<boolean> {
    try {
      this.logger.info('Initializing Supabase connection');
      this.config = config;
      
      // Validate configuration
      if (!config.supabaseUrl || !config.supabaseKey) {
        throw new Error('Supabase URL and key are required');
      }

      // Create Supabase client
      this.supabase = createClient(config.supabaseUrl, config.supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      });

      // Test connection
      await this.testConnection();
      this.isConnected = true;
      
      this.logger.info('Supabase connection established successfully');
      return true;
    } catch (error) {
      this.logger.error('Failed to initialize Supabase connection', error as Error);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Check if service is connected
   */
  public getIsConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Save session to database
   */
  public async saveSession(session: Session): Promise<boolean> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot save session: not connected to database');
      return false;
    }

    try {
      this.logger.debug(`Saving session: ${session.id}`);
      
      const { error } = await this.supabase
        .from('sessions')
        .insert([session]);
      
      if (error) {
        throw error;
      }
      
      this.logger.info(`Session saved successfully: ${session.id}`);
      return true;
    } catch (error) {
      this.logger.error('Failed to save session', error as Error);
      return false;
    }
  }

  /**
   * Save language usage to database
   */
  public async saveLanguageUsage(languageUsage: LanguageUsage[]): Promise<boolean> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot save language usage: not connected to database');
      return false;
    }

    try {
      this.logger.debug(`Saving language usage for ${languageUsage.length} languages`);
      
      const { error } = await this.supabase
        .from('language_usage')
        .insert(languageUsage);
      
      if (error) {
        throw error;
      }
      
      this.logger.info(`Language usage saved successfully for ${languageUsage.length} languages`);
      return true;
    } catch (error) {
      this.logger.error('Failed to save language usage', error as Error);
      return false;
    }
  }

  /**
   * Get user preferences
   */
  public async getUserPreferences(userId: string): Promise<UserPreferences | null> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot get user preferences: not connected to database');
      return null;
    }

    try {
      this.logger.debug(`Getting user preferences for: ${userId}`);
      
      const { data, error } = await this.supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned, return default preferences
          this.logger.debug(`User preferences not found, returning defaults: ${userId}`);
          return this.getDefaultUserPreferences(userId);
        }
        throw error;
      }
      
      return data as UserPreferences;
    } catch (error) {
      this.logger.error('Failed to get user preferences', error as Error);
      return null;
    }
  }

  /**
   * Save user preferences
   */
  public async saveUserPreferences(preferences: UserPreferences): Promise<boolean> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot save user preferences: not connected to database');
      return false;
    }

    try {
      this.logger.debug(`Saving user preferences for: ${preferences.userId}`);
      
      const { error } = await this.supabase
        .from('user_preferences')
        .upsert([preferences]);
      
      if (error) {
        throw error;
      }
      
      this.logger.info(`User preferences saved successfully for: ${preferences.userId}`);
      return true;
    } catch (error) {
      this.logger.error('Failed to save user preferences', error as Error);
      return false;
    }
  }

  /**
   * Get sessions for a date range
   */
  public async getSessionsByDateRange(
    userId: string, 
    startDate: string, 
    endDate: string
  ): Promise<Session[]> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot get sessions: not connected to database');
      return [];
    }

    try {
      this.logger.debug(`Getting sessions for user ${userId} from ${startDate} to ${endDate}`);
      
      const { data, error } = await this.supabase
        .from('sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: false });
      
      if (error) {
        throw error;
      }
      
      return data as Session[];
    } catch (error) {
      this.logger.error('Failed to get sessions', error as Error);
      return [];
    }
  }

  /**
   * Get language usage statistics
   */
  public async getLanguageStatistics(
    userId: string, 
    startDate: string, 
    endDate: string
  ): Promise<LanguageUsage[]> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot get language statistics: not connected to database');
      return [];
    }

    try {
      this.logger.debug(`Getting language statistics for user ${userId}`);
      
      const { data, error } = await this.supabase
        .from('language_usage')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', startDate)
        .lte('created_at', endDate);
      
      if (error) {
        throw error;
      }
      
      return data as LanguageUsage[];
    } catch (error) {
      this.logger.error('Failed to get language statistics', error as Error);
      return [];
    }
  }

  /**
   * Test database connection
   */
  public async testConnection(): Promise<boolean> {
    if (!this.supabase) {
      return false;
    }

    try {
      const { error } = await this.supabase
        .from('sessions')
        .select('count', { count: 'exact' })
        .limit(1);
      
      return !error;
    } catch (error) {
      this.logger.error('Database connection test failed', error as Error);
      return false;
    }
  }

  /**
   * Create database tables (handled via Supabase dashboard/migrations)
   */
  public async createTables(): Promise<boolean> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot create tables: not connected to database');
      return false;
    }

    try {
      this.logger.info('Checking database tables');
      
      // In real implementation, tables are created via Supabase dashboard or migration scripts
      // This method can be used to verify table existence
      const { error } = await this.supabase
        .from('sessions')
        .select('count', { count: 'exact' })
        .limit(1);
      
      if (error) {
        this.logger.error('Database tables may not exist or are not accessible');
        return false;
      }
      
      this.logger.info('Database tables are accessible');
      return true;
    } catch (error) {
      this.logger.error('Failed to verify database tables', error as Error);
      return false;
    }
  }

  /**
   * Clean up old data
   */
  public async cleanupOldData(daysToKeep: number = 90): Promise<boolean> {
    if (!this.isConnected || !this.supabase) {
      this.logger.error('Cannot cleanup data: not connected to database');
      return false;
    }

    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
      
      this.logger.info(`Cleaning up data older than ${daysToKeep} days`);
      
      const { error } = await this.supabase
        .from('sessions')
        .delete()
        .lt('created_at', cutoffDate.toISOString());
      
      if (error) {
        throw error;
      }
      
      this.logger.info('Data cleanup completed successfully');
      return true;
    } catch (error) {
      this.logger.error('Failed to cleanup old data', error as Error);
      return false;
    }
  }

  private getDefaultUserPreferences(userId: string): UserPreferences {
    return {
      userId,
      selectedTheme: 'minimal' as any,
      dailyUpdateTime: '23:59',
      timezone: 'UTC',
      autoUpdateEnabled: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
}
