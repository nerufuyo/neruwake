/**
 * Main NeruWake extension class with VSCode integration
 */

import * as vscode from 'vscode';
import { SessionManager } from './core/SessionManager';
import { ConfigurationManager } from './core/ConfigurationManager';
import { SupabaseService } from './services/SupabaseService';
import { GitHubService } from './services/GitHubService';
import { SessionRepository } from './repositories/SessionRepository';
import { UserPreferencesRepository } from './repositories/UserPreferencesRepository';
import { StatusBarProvider, StatisticsViewProvider } from './ui/StatusBarProvider';
import { ActivityType, DatabaseConfig, GitHubConfig } from './models/types';
import { Logger, LogLevel } from './utils/Logger';

export class NeruWakeExtension {
  private context: vscode.ExtensionContext;
  private sessionManager: SessionManager;
  private configManager: ConfigurationManager;
  private supabaseService: SupabaseService;
  private githubService: GitHubService;
  private sessionRepository: SessionRepository;
  private userPreferencesRepository: UserPreferencesRepository;
  private statusBarProvider: StatusBarProvider;
  private statisticsViewProvider: StatisticsViewProvider;
  private logger: Logger;
  private disposables: vscode.Disposable[] = [];
  private statusBarItem: vscode.StatusBarItem;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.logger = Logger.getInstance();
    this.logger.setContext('NeruWakeExtension');
    
    // Initialize managers and services
    this.sessionManager = SessionManager.getInstance();
    this.configManager = ConfigurationManager.getInstance();
    this.supabaseService = SupabaseService.getInstance();
    this.githubService = GitHubService.getInstance();
    this.sessionRepository = SessionRepository.getInstance();
    this.userPreferencesRepository = UserPreferencesRepository.getInstance();
    this.statusBarProvider = StatusBarProvider.getInstance();
    this.statisticsViewProvider = StatisticsViewProvider.getInstance();

    // Create status bar item
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'neruwake.showStats';
  }

  /**
   * Activate the extension
   */
  public async activate(): Promise<void> {
    try {
      this.logger.info('Activating NeruWake extension');

      // Set log level based on environment
      const isDev = process.env.NODE_ENV === 'development';
      this.logger.setLogLevel(isDev ? LogLevel.DEBUG : LogLevel.INFO);

      // Initialize services
      await this.initializeServices();

      // Register commands
      this.registerCommands();

      // Register event listeners
      this.registerEventListeners();

      // Initialize UI components
      this.initializeUI();

      // Auto-start session if configured
      const config = vscode.workspace.getConfiguration('neruwake');
      if (config.get('autoStart', true)) {
        this.startSession();
      }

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
    try {
      this.logger.info('Deactivating NeruWake extension');

      // End current session if active
      if (this.sessionManager.getIsTracking()) {
        await this.stopSession();
      }

      // Dispose all resources
      this.disposables.forEach(disposable => disposable.dispose());
      this.statusBarItem.dispose();

      this.logger.info('NeruWake extension deactivated successfully');
    } catch (error) {
      this.logger.error('Error during deactivation', error as Error);
    }
  }

  /**
   * Initialize external services
   */
  private async initializeServices(): Promise<void> {
    // Initialize Supabase
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      const dbConfig: DatabaseConfig = {
        supabaseUrl,
        supabaseKey
      };
      await this.supabaseService.initialize(dbConfig);
    } else {
      this.logger.warn('Supabase credentials not found, running in offline mode');
    }

    // Initialize GitHub service
    const githubToken = process.env.GITHUB_TOKEN;
    const githubConfig: GitHubConfig = {
      token: githubToken,
      apiUrl: 'https://api.github.com',
      rateLimit: {
        requestsPerHour: 5000,
        remaining: 5000,
        resetTime: new Date(Date.now() + 3600000)
      }
    };
    await this.githubService.initialize(githubConfig);
  }

  /**
   * Register VSCode commands
   */
  private registerCommands(): void {
    const commands = [
      {
        id: 'neruwake.startSession',
        handler: () => this.startSession()
      },
      {
        id: 'neruwake.stopSession',
        handler: () => this.stopSession()
      },
      {
        id: 'neruwake.showStats',
        handler: () => this.showStatistics()
      },
      {
        id: 'neruwake.openSettings',
        handler: () => this.openSettings()
      },
      {
        id: 'neruwake.syncGitHub',
        handler: () => this.syncToGitHub()
      }
    ];

    commands.forEach(({ id, handler }) => {
      const disposable = vscode.commands.registerCommand(id, handler);
      this.disposables.push(disposable);
    });
  }

  /**
   * Register event listeners
   */
  private registerEventListeners(): void {
    // File system watchers
    const documentChangeListener = vscode.workspace.onDidChangeTextDocument(event => {
      if (event.document.uri.scheme === 'file') {
        this.sessionManager.recordFileActivity(
          event.document.uri.fsPath,
          ActivityType.FILE_EDIT
        );
        this.updateStatusBar();
      }
    });

    const documentOpenListener = vscode.workspace.onDidOpenTextDocument(document => {
      if (document.uri.scheme === 'file') {
        this.sessionManager.recordFileActivity(
          document.uri.fsPath,
          ActivityType.FILE_OPEN
        );
        this.updateStatusBar();
      }
    });

    const documentSaveListener = vscode.workspace.onDidSaveTextDocument(document => {
      if (document.uri.scheme === 'file') {
        this.sessionManager.recordFileActivity(
          document.uri.fsPath,
          ActivityType.FILE_SAVE
        );
        this.updateStatusBar();
      }
    });

    // Configuration changes
    const configChangeListener = vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration('neruwake')) {
        this.handleConfigurationChange();
      }
    });

    this.disposables.push(
      documentChangeListener,
      documentOpenListener,
      documentSaveListener,
      configChangeListener
    );
  }

  /**
   * Initialize UI components
   */
  private initializeUI(): void {
    this.statusBarProvider.initialize();
    this.statusBarItem.show();
    this.updateStatusBar();

    // Auto-update status bar every 30 seconds
    const statusUpdateInterval = setInterval(() => {
      this.updateStatusBar();
    }, 30000);

    this.disposables.push({
      dispose: () => clearInterval(statusUpdateInterval)
    });
  }

  /**
   * Start tracking session
   */
  private startSession(): void {
    try {
      const userId = this.getUserId();
      const session = this.sessionManager.startSession(userId);
      
      this.updateStatusBar();
      vscode.window.showInformationMessage(
        `NeruWake: Started tracking session ${session.id.slice(0, 8)}...`
      );
      
      this.logger.info(`Started session: ${session.id}`);
    } catch (error) {
      this.logger.error('Failed to start session', error as Error);
      vscode.window.showErrorMessage('Failed to start tracking session');
    }
  }

  /**
   * Stop tracking session
   */
  private async stopSession(): Promise<void> {
    try {
      const session = this.sessionManager.endSession();
      
      if (session) {
        // Save session to repository
        await this.sessionRepository.saveSession(session);
        
        // Save language usage data
        const languageUsages = this.sessionManager.getLanguageUsage();
        if (languageUsages.length > 0) {
          await this.sessionRepository.saveLanguageUsage(languageUsages);
        }

        this.updateStatusBar();
        vscode.window.showInformationMessage(
          `NeruWake: Session ended. Duration: ${session.getDuration()} minutes`
        );
        
        this.logger.info(`Ended session: ${session.id}, Duration: ${session.getDuration()} minutes`);
      }
    } catch (error) {
      this.logger.error('Failed to stop session', error as Error);
      vscode.window.showErrorMessage('Failed to stop tracking session');
    }
  }

  /**
   * Show statistics view
   */
  private showStatistics(): void {
    try {
      const panel = vscode.window.createWebviewPanel(
        'neruwakeStats',
        'NeruWake Statistics',
        vscode.ViewColumn.Two,
        {
          enableScripts: true,
          retainContextWhenHidden: true
        }
      );

      const stats = this.sessionManager.getSessionStatistics();
      const currentSession = this.sessionManager.getCurrentSession();
      
      const statisticsData = {
        isActive: currentSession?.getIsActive() || false,
        ...stats
      };

      panel.webview.html = this.statisticsViewProvider.getWebviewContent();
      this.statisticsViewProvider.updateStatistics(statisticsData);

      // Handle messages from webview
      panel.webview.onDidReceiveMessage(message => {
        switch (message.command) {
          case 'refresh':
            const updatedStats = this.sessionManager.getSessionStatistics();
            this.statisticsViewProvider.updateStatistics({
              isActive: this.sessionManager.getIsTracking(),
              ...updatedStats
            });
            break;
          case 'startSession':
            this.startSession();
            break;
        }
      });

      this.disposables.push(panel);
    } catch (error) {
      this.logger.error('Failed to show statistics', error as Error);
      vscode.window.showErrorMessage('Failed to open statistics view');
    }
  }

  /**
   * Open extension settings
   */
  private openSettings(): void {
    vscode.commands.executeCommand('workbench.action.openSettings', 'neruwake');
  }

  /**
   * Sync data to GitHub profile
   */
  private async syncToGitHub(): Promise<void> {
    try {
      if (!this.githubService.getIsAuthenticated()) {
        vscode.window.showWarningMessage('GitHub integration not configured');
        return;
      }

      const config = vscode.workspace.getConfiguration('neruwake');
      const username = config.get<string>('githubIntegration.username');
      const theme = config.get<string>('theme', 'minimal');

      if (!username) {
        vscode.window.showWarningMessage('GitHub username not configured');
        return;
      }

      const stats = this.sessionManager.getSessionStatistics();
      const currentSession = this.sessionManager.getCurrentSession();
      
      const syncData = {
        ...stats,
        wakeUpTime: currentSession?.wakeUpTime,
        date: new Date().toISOString().split('T')[0]
      };

      vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Syncing to GitHub profile...',
        cancellable: false
      }, async () => {
        const success = await this.githubService.updateProfileReadme(
          username,
          syncData,
          theme as any
        );

        if (success) {
          vscode.window.showInformationMessage('Successfully synced to GitHub profile');
        } else {
          vscode.window.showErrorMessage('Failed to sync to GitHub profile');
        }
      });

    } catch (error) {
      this.logger.error('Failed to sync to GitHub', error as Error);
      vscode.window.showErrorMessage('Failed to sync to GitHub profile');
    }
  }

  /**
   * Update status bar display
   */
  private updateStatusBar(): void {
    const stats = this.sessionManager.getSessionStatistics();
    const isTracking = this.sessionManager.getIsTracking();

    this.statusBarProvider.updateStatus({
      isTracking,
      totalTime: stats.totalTime,
      currentLanguage: stats.languages[0]?.language
    });

    // Update VSCode status bar item
    if (isTracking) {
      this.statusBarItem.text = `$(clock) ${this.formatDuration(stats.totalTime)}`;
      this.statusBarItem.tooltip = `NeruWake: Active for ${this.formatDuration(stats.totalTime)}`;
      this.statusBarItem.backgroundColor = undefined;
    } else {
      this.statusBarItem.text = '$(clock) Inactive';
      this.statusBarItem.tooltip = 'NeruWake: Click to start tracking';
      this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    }
  }

  /**
   * Handle configuration changes
   */
  private handleConfigurationChange(): void {
    this.logger.info('Configuration changed, updating extension settings');
    
    const config = vscode.workspace.getConfiguration('neruwake');
    this.configManager.updateConfiguration({
      autoStart: config.get('autoStart', true),
      githubIntegration: {
        enabled: config.get('githubIntegration.enabled', false),
        username: config.get('githubIntegration.username', ''),
        updateTime: config.get('githubIntegration.updateTime', '23:59')
      },
      theme: config.get('theme', 'minimal') as any,
      timezone: config.get('timezone', 'UTC')
    });
  }

  /**
   * Get unique user identifier
   */
  private getUserId(): string {
    const machineId = vscode.env.machineId;
    const sessionId = vscode.env.sessionId;
    return `vscode-${machineId}-${sessionId}`;
  }

  /**
   * Format duration in minutes to readable string
   */
  private formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours === 0) {
      return `${mins}m`;
    }
    
    return `${hours}h ${mins}m`;
  }
}
