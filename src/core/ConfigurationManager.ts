/**
 * Configuration manager for NeruWake extension
 */

import { ExtensionConfiguration, ThemeType } from '../models/types';
import { safeJsonParse } from '../utils/helpers';
import { Logger } from '../utils/Logger';

export class ConfigurationManager {
  private static instance: ConfigurationManager;
  private config: ExtensionConfiguration;
  private logger: Logger;

  private constructor() {
    this.config = this.loadDefaultConfiguration();
    this.logger = Logger.getInstance();
    this.logger.setContext('ConfigurationManager');
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ConfigurationManager {
    if (!ConfigurationManager.instance) {
      ConfigurationManager.instance = new ConfigurationManager();
    }
    return ConfigurationManager.instance;
  }

  /**
   * Get current configuration
   */
  public getConfiguration(): ExtensionConfiguration {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  public updateConfiguration(updates: Partial<ExtensionConfiguration>): void {
    this.config = { ...this.config, ...updates };
    this.saveConfiguration();
  }

  /**
   * Get specific configuration value
   */
  public get<K extends keyof ExtensionConfiguration>(key: K): ExtensionConfiguration[K] {
    return this.config[key];
  }

  /**
   * Set specific configuration value
   */
  public set<K extends keyof ExtensionConfiguration>(
    key: K, 
    value: ExtensionConfiguration[K]
  ): void {
    this.config[key] = value;
    this.saveConfiguration();
  }

  /**
   * Reset configuration to defaults
   */
  public resetToDefaults(): void {
    this.config = this.loadDefaultConfiguration();
    this.saveConfiguration();
  }

  /**
   * Load configuration from storage
   */
  public async loadConfiguration(): Promise<void> {
    try {
      // In a real VSCode extension, this would use workspace configuration
      // For now, we'll use localStorage simulation
      const stored = this.getStoredConfig();
      if (stored) {
        this.config = { ...this.config, ...stored };
      }
    } catch (error) {
      this.logger.error('Failed to load configuration', error as Error);
    }
  }

  /**
   * Validate configuration values
   */
  public validateConfiguration(): string[] {
    const errors: string[] = [];

    if (this.config.githubIntegration.enabled) {
      if (!this.config.githubIntegration.username) {
        errors.push('GitHub username is required when GitHub integration is enabled');
      }

      if (!this.isValidTimeFormat(this.config.githubIntegration.updateTime)) {
        errors.push('Invalid update time format. Use HH:MM format');
      }
    }

    if (!Object.values(ThemeType).includes(this.config.theme)) {
      errors.push('Invalid theme selected');
    }

    return errors;
  }

  /**
   * Export configuration to JSON
   */
  public exportConfiguration(): string {
    return JSON.stringify(this.config, null, 2);
  }

  /**
   * Import configuration from JSON
   */
  public importConfiguration(jsonConfig: string): boolean {
    try {
      const imported = safeJsonParse(jsonConfig, null);
      if (imported && this.isValidConfiguration(imported)) {
        this.config = { ...this.config, ...imported as ExtensionConfiguration };
        this.saveConfiguration();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  private loadDefaultConfiguration(): ExtensionConfiguration {
    return {
      autoStart: true,
      githubIntegration: {
        enabled: false,
        username: '',
        updateTime: '23:59'
      },
      theme: ThemeType.MINIMAL,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    };
  }

  private saveConfiguration(): void {
    try {
      // In a real VSCode extension, this would save to workspace configuration
      this.setStoredConfig(this.config);
    } catch (error) {
      this.logger.error('Failed to save configuration', error as Error);
    }
  }

  private getStoredConfig(): ExtensionConfiguration | null {
    // Placeholder for actual storage implementation
    // In VSCode extension, would use vscode.workspace.getConfiguration()
    return null;
  }

  private setStoredConfig(config: ExtensionConfiguration): void {
    // Placeholder for actual storage implementation
    // In VSCode extension, would use vscode.workspace.getConfiguration().update()
  }

  private isValidTimeFormat(time: string): boolean {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  }

  private isValidConfiguration(config: any): config is ExtensionConfiguration {
    return (
      typeof config === 'object' &&
      typeof config.autoStart === 'boolean' &&
      typeof config.githubIntegration === 'object' &&
      typeof config.githubIntegration.enabled === 'boolean' &&
      typeof config.githubIntegration.username === 'string' &&
      typeof config.githubIntegration.updateTime === 'string' &&
      typeof config.theme === 'string' &&
      Object.values(ThemeType).includes(config.theme) &&
      typeof config.timezone === 'string'
    );
  }
}
