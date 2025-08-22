/**
 * User preferences repository for configuration persistence
 */

import { UserPreferences, ThemeType } from '../models/types';
import { SupabaseService } from '../services/SupabaseService';
import { Logger } from '../utils/Logger';

export class UserPreferencesRepository {
  private static instance: UserPreferencesRepository;
  private supabaseService: SupabaseService;
  private logger: Logger;
  private cachedPreferences: Map<string, UserPreferences> = new Map();

  private constructor() {
    this.supabaseService = SupabaseService.getInstance();
    this.logger = Logger.getInstance();
    this.logger.setContext('UserPreferencesRepository');
  }

  public static getInstance(): UserPreferencesRepository {
    if (!UserPreferencesRepository.instance) {
      UserPreferencesRepository.instance = new UserPreferencesRepository();
    }
    return UserPreferencesRepository.instance;
  }

  /**
   * Get user preferences
   */
  public async getUserPreferences(userId: string): Promise<UserPreferences> {
    try {
      // Check cache first
      const cached = this.cachedPreferences.get(userId);
      if (cached) {
        this.logger.debug(`Retrieved preferences from cache for user: ${userId}`);
        return cached;
      }

      // Get from database
      const preferences = await this.supabaseService.getUserPreferences(userId);
      
      if (preferences) {
        // Cache the preferences
        this.cachedPreferences.set(userId, preferences);
        this.logger.debug(`Retrieved preferences from database for user: ${userId}`);
        return preferences;
      }

      // Return default preferences if none found
      const defaultPreferences = this.createDefaultPreferences(userId);
      await this.saveUserPreferences(defaultPreferences);
      
      return defaultPreferences;
    } catch (error) {
      this.logger.error('Error retrieving user preferences', error as Error);
      return this.createDefaultPreferences(userId);
    }
  }

  /**
   * Save user preferences
   */
  public async saveUserPreferences(preferences: UserPreferences): Promise<boolean> {
    try {
      this.logger.debug(`Saving preferences for user: ${preferences.userId}`);
      
      // Update timestamp
      preferences.updatedAt = new Date();
      
      // Save to cache
      this.cachedPreferences.set(preferences.userId, preferences);
      
      // Save to database
      const success = await this.supabaseService.saveUserPreferences(preferences);
      
      if (success) {
        this.logger.info(`Preferences saved successfully for user: ${preferences.userId}`);
      }
      
      return success;
    } catch (error) {
      this.logger.error('Error saving user preferences', error as Error);
      return false;
    }
  }

  /**
   * Update specific preference
   */
  public async updatePreference<K extends keyof UserPreferences>(
    userId: string,
    key: K,
    value: UserPreferences[K]
  ): Promise<boolean> {
    try {
      const preferences = await this.getUserPreferences(userId);
      preferences[key] = value;
      
      return await this.saveUserPreferences(preferences);
    } catch (error) {
      this.logger.error('Error updating user preference', error as Error);
      return false;
    }
  }

  /**
   * Get GitHub integration settings
   */
  public async getGitHubSettings(userId: string): Promise<{
    enabled: boolean;
    username?: string;
    token?: string;
    updateTime: string;
  }> {
    try {
      const preferences = await this.getUserPreferences(userId);
      
      return {
        enabled: preferences.autoUpdateEnabled && !!preferences.githubUsername,
        username: preferences.githubUsername,
        token: preferences.githubToken,
        updateTime: preferences.dailyUpdateTime
      };
    } catch (error) {
      this.logger.error('Error retrieving GitHub settings', error as Error);
      return {
        enabled: false,
        updateTime: '23:59'
      };
    }
  }

  /**
   * Update GitHub integration settings
   */
  public async updateGitHubSettings(
    userId: string,
    settings: {
      enabled?: boolean;
      username?: string;
      token?: string;
      updateTime?: string;
    }
  ): Promise<boolean> {
    try {
      const preferences = await this.getUserPreferences(userId);
      
      if (settings.enabled !== undefined) {
        preferences.autoUpdateEnabled = settings.enabled;
      }
      
      if (settings.username !== undefined) {
        preferences.githubUsername = settings.username;
      }
      
      if (settings.token !== undefined) {
        preferences.githubToken = settings.token;
      }
      
      if (settings.updateTime !== undefined) {
        preferences.dailyUpdateTime = settings.updateTime;
      }
      
      return await this.saveUserPreferences(preferences);
    } catch (error) {
      this.logger.error('Error updating GitHub settings', error as Error);
      return false;
    }
  }

  /**
   * Get theme preference
   */
  public async getTheme(userId: string): Promise<ThemeType> {
    try {
      const preferences = await this.getUserPreferences(userId);
      return preferences.selectedTheme;
    } catch (error) {
      this.logger.error('Error retrieving theme preference', error as Error);
      return ThemeType.MINIMAL;
    }
  }

  /**
   * Update theme preference
   */
  public async updateTheme(userId: string, theme: ThemeType): Promise<boolean> {
    try {
      return await this.updatePreference(userId, 'selectedTheme', theme);
    } catch (error) {
      this.logger.error('Error updating theme preference', error as Error);
      return false;
    }
  }

  /**
   * Get timezone preference
   */
  public async getTimezone(userId: string): Promise<string> {
    try {
      const preferences = await this.getUserPreferences(userId);
      return preferences.timezone;
    } catch (error) {
      this.logger.error('Error retrieving timezone preference', error as Error);
      return 'UTC';
    }
  }

  /**
   * Update timezone preference
   */
  public async updateTimezone(userId: string, timezone: string): Promise<boolean> {
    try {
      return await this.updatePreference(userId, 'timezone', timezone);
    } catch (error) {
      this.logger.error('Error updating timezone preference', error as Error);
      return false;
    }
  }

  /**
   * Reset preferences to defaults
   */
  public async resetToDefaults(userId: string): Promise<boolean> {
    try {
      const defaultPreferences = this.createDefaultPreferences(userId);
      return await this.saveUserPreferences(defaultPreferences);
    } catch (error) {
      this.logger.error('Error resetting preferences to defaults', error as Error);
      return false;
    }
  }

  /**
   * Export user preferences
   */
  public async exportPreferences(userId: string): Promise<string> {
    try {
      const preferences = await this.getUserPreferences(userId);
      
      // Remove sensitive data before export
      const exportData = {
        ...preferences,
        githubToken: undefined // Don't export token for security
      };
      
      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      this.logger.error('Error exporting preferences', error as Error);
      return '';
    }
  }

  /**
   * Import user preferences
   */
  public async importPreferences(userId: string, preferencesJson: string): Promise<boolean> {
    try {
      const importedData = JSON.parse(preferencesJson);
      
      // Validate imported data
      if (!this.isValidPreferences(importedData)) {
        this.logger.error('Invalid preferences data for import');
        return false;
      }
      
      // Merge with existing preferences (preserve sensitive data)
      const currentPreferences = await this.getUserPreferences(userId);
      
      const updatedPreferences: UserPreferences = {
        ...currentPreferences,
        ...importedData,
        userId, // Ensure correct user ID
        githubToken: currentPreferences.githubToken, // Keep existing token
        updatedAt: new Date()
      };
      
      return await this.saveUserPreferences(updatedPreferences);
    } catch (error) {
      this.logger.error('Error importing preferences', error as Error);
      return false;
    }
  }

  /**
   * Clear cached preferences
   */
  public clearCache(userId?: string): void {
    if (userId) {
      this.cachedPreferences.delete(userId);
      this.logger.debug(`Cleared cached preferences for user: ${userId}`);
    } else {
      this.cachedPreferences.clear();
      this.logger.debug('Cleared all cached preferences');
    }
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): {
    totalUsers: number;
    memoryUsage: number;
  } {
    return {
      totalUsers: this.cachedPreferences.size,
      memoryUsage: this.estimateMemoryUsage()
    };
  }

  private createDefaultPreferences(userId: string): UserPreferences {
    return {
      userId,
      selectedTheme: ThemeType.MINIMAL,
      dailyUpdateTime: '23:59',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      autoUpdateEnabled: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  private isValidPreferences(data: any): boolean {
    return (
      typeof data === 'object' &&
      data !== null &&
      typeof data.selectedTheme === 'string' &&
      Object.values(ThemeType).includes(data.selectedTheme) &&
      typeof data.dailyUpdateTime === 'string' &&
      typeof data.timezone === 'string' &&
      typeof data.autoUpdateEnabled === 'boolean'
    );
  }

  private estimateMemoryUsage(): number {
    let totalSize = 0;
    
    for (const preferences of this.cachedPreferences.values()) {
      totalSize += JSON.stringify(preferences).length * 2; // UTF-16 encoding
    }
    
    return totalSize;
  }
}
