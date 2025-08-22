/**
 * NeruWake VSCode Extension Entry Point
 */

import { SessionManager } from './core/SessionManager';
import { ConfigurationManager } from './core/ConfigurationManager';
import { ActivityType } from './models/types';
import { Logger, LogLevel } from './utils/Logger';

/**
 * Main extension class following clean architecture principles
 */
export class NeruWakeExtension {
  private sessionManager: SessionManager;
  private configManager: ConfigurationManager;
  private logger: Logger;
  private isActivated: boolean = false;
  private disposables: Array<{ dispose(): void }> = [];

  constructor() {
    this.logger = Logger.getInstance();
    this.logger.setContext('NeruWakeExtension');
    this.sessionManager = SessionManager.getInstance();
    this.configManager = ConfigurationManager.getInstance();
  }

  /**
   * Activate the extension
   */
  public async activate(): Promise<void> {
    if (this.isActivated) {
      this.logger.warn('Extension already activated');
      return;
    }

    try {
      this.logger.info('Activating NeruWake extension');

      // Load configuration
      await this.configManager.loadConfiguration();

      // Validate configuration
      const configErrors = this.configManager.validateConfiguration();
      if (configErrors.length > 0) {
        this.logger.warn('Configuration validation errors', configErrors);
      }

      // Set log level for development
      // Default to INFO level
      this.logger.setLogLevel(LogLevel.INFO);

      // Auto-start session if configured
      if (this.configManager.get('autoStart')) {
        this.startSession();
      }

      this.isActivated = true;
      this.logger.info('NeruWake extension activated successfully');

    } catch (error) {
      this.logger.error('Failed to activate extension', error as Error);
      throw error;
    }
  }

  /**
   * Deactivate the extension
   */
  public async deactivate(): Promise<void> {
    if (!this.isActivated) {
      return;
    }

    this.logger.info('Deactivating NeruWake extension');

    try {
      // End current session if active
      const session = this.sessionManager.getCurrentSession();
      if (session && session.getIsActive()) {
        this.sessionManager.endSession();
        this.logger.info('Ended active session during deactivation');
      }

      // Dispose all resources
      this.disposables.forEach(disposable => {
        try {
          disposable.dispose();
        } catch (error) {
          this.logger.error('Error disposing resource', error as Error);
        }
      });
      this.disposables = [];

      this.isActivated = false;
      this.logger.info('NeruWake extension deactivated successfully');

    } catch (error) {
      this.logger.error('Error during deactivation', error as Error);
    }
  }

  /**
   * Start a new tracking session
   */
  public startSession(): void {
    try {
      const userId = this.getUserId();
      const session = this.sessionManager.startSession(userId);
      this.logger.info(`Started new session: ${session.id}`);
    } catch (error) {
      this.logger.error('Failed to start session', error as Error);
    }
  }

  /**
   * Stop the current tracking session
   */
  public stopSession(): void {
    try {
      const session = this.sessionManager.endSession();
      if (session) {
        this.logger.info(`Stopped session: ${session.id}, Duration: ${session.getDuration()} minutes`);
      }
    } catch (error) {
      this.logger.error('Failed to stop session', error as Error);
    }
  }

  /**
   * Record file activity
   */
  public recordFileActivity(filePath: string, activityType: ActivityType): void {
    try {
      this.sessionManager.recordFileActivity(filePath, activityType);
    } catch (error) {
      this.logger.error('Failed to record file activity', error as Error);
    }
  }

  /**
   * Get current session statistics
   */
  public getCurrentStats(): {
    isActive: boolean;
    totalTime: number;
    languages: Array<{ language: string; time: number; percentage: number }>;
    fileCount: number;
  } {
    const session = this.sessionManager.getCurrentSession();
    const stats = this.sessionManager.getSessionStatistics();
    
    return {
      isActive: session?.getIsActive() || false,
      ...stats
    };
  }

  /**
   * Open extension settings
   */
  public openSettings(): void {
    // Placeholder for settings UI
    this.logger.info('Opening extension settings');
  }

  /**
   * Trigger GitHub profile sync
   */
  public async syncToGitHub(): Promise<void> {
    try {
      this.logger.info('Triggering GitHub profile sync');
      // Placeholder for GitHub sync functionality
    } catch (error) {
      this.logger.error('Failed to sync to GitHub', error as Error);
    }
  }

  /**
   * Get extension status
   */
  public getStatus(): {
    isActivated: boolean;
    isTracking: boolean;
    sessionId?: string;
    configuration: any;
  } {
    const currentSession = this.sessionManager.getCurrentSession();
    
    return {
      isActivated: this.isActivated,
      isTracking: this.sessionManager.getIsTracking(),
      sessionId: currentSession?.id,
      configuration: this.configManager.getConfiguration()
    };
  }

  /**
   * Add disposable resource
   */
  public addDisposable(disposable: { dispose(): void }): void {
    this.disposables.push(disposable);
  }

  /**
   * Handle extension errors
   */
  public handleError(error: Error, context: string): void {
    this.logger.error(`Error in ${context}`, error);
  }

  private getUserId(): string {
    // In a real VSCode extension, this would get the user's unique identifier
    // For now, generate a simple ID based on machine
    return 'user-' + Date.now().toString(36);
  }
}

// Global extension instance
let extensionInstance: NeruWakeExtension | null = null;

/**
 * VSCode extension activation function
 */
export async function activate(): Promise<void> {
  if (!extensionInstance) {
    extensionInstance = new NeruWakeExtension();
  }
  
  await extensionInstance.activate();
}

/**
 * VSCode extension deactivation function
 */
export async function deactivate(): Promise<void> {
  if (extensionInstance) {
    await extensionInstance.deactivate();
  }
}

/**
 * Get the current extension instance
 */
export function getExtensionInstance(): NeruWakeExtension | null {
  return extensionInstance;
}
