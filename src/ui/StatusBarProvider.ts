/**
 * Status bar provider for NeruWake extension
 */

import { Logger } from '../utils/Logger';
import { formatDuration } from '../utils/helpers';

export class StatusBarProvider {
  private static instance: StatusBarProvider;
  private logger: Logger;
  private isVisible: boolean = false;
  private currentStatus: {
    isTracking: boolean;
    totalTime: number;
    currentLanguage?: string;
  } = {
    isTracking: false,
    totalTime: 0
  };

  private constructor() {
    this.logger = Logger.getInstance();
    this.logger.setContext('StatusBarProvider');
  }

  public static getInstance(): StatusBarProvider {
    if (!StatusBarProvider.instance) {
      StatusBarProvider.instance = new StatusBarProvider();
    }
    return StatusBarProvider.instance;
  }

  /**
   * Initialize the status bar
   */
  public initialize(): void {
    this.logger.info('Initializing status bar');
    this.isVisible = true;
    this.updateDisplay();
  }

  /**
   * Update status bar with current session info
   */
  public updateStatus(status: {
    isTracking: boolean;
    totalTime: number;
    currentLanguage?: string;
  }): void {
    this.currentStatus = status;
    this.updateDisplay();
  }

  /**
   * Show the status bar
   */
  public show(): void {
    this.isVisible = true;
    this.updateDisplay();
  }

  /**
   * Hide the status bar
   */
  public hide(): void {
    this.isVisible = false;
    this.updateDisplay();
  }

  /**
   * Dispose of status bar resources
   */
  public dispose(): void {
    this.logger.info('Disposing status bar');
    this.isVisible = false;
  }

  private updateDisplay(): void {
    if (!this.isVisible) {
      return;
    }

    const { isTracking, totalTime, currentLanguage } = this.currentStatus;
    
    let text = 'NeruWake';
    let tooltip = 'NeruWake Time Tracker';

    if (isTracking) {
      text = `$(clock) ${formatDuration(totalTime)}`;
      tooltip = `Active coding time: ${formatDuration(totalTime)}`;
      
      if (currentLanguage) {
        text += ` (${currentLanguage})`;
        tooltip += `\nCurrent language: ${currentLanguage}`;
      }
    } else {
      text = '$(clock) Inactive';
      tooltip = 'NeruWake - Click to start tracking';
    }

    // In a real VSCode extension, this would update the actual status bar item
    this.logger.debug(`Status bar update: ${text}`);
  }
}

/**
 * Statistics view provider for extension sidebar
 */
export class StatisticsViewProvider {
  private static instance: StatisticsViewProvider;
  private logger: Logger;
  private currentStats: any = null;

  private constructor() {
    this.logger = Logger.getInstance();
    this.logger.setContext('StatisticsViewProvider');
  }

  public static getInstance(): StatisticsViewProvider {
    if (!StatisticsViewProvider.instance) {
      StatisticsViewProvider.instance = new StatisticsViewProvider();
    }
    return StatisticsViewProvider.instance;
  }

  /**
   * Update statistics display
   */
  public updateStatistics(stats: {
    isActive: boolean;
    totalTime: number;
    languages: Array<{ language: string; time: number; percentage: number }>;
    fileCount: number;
  }): void {
    this.currentStats = stats;
    this.refreshView();
  }

  /**
   * Get HTML content for statistics view
   */
  public getWebviewContent(): string {
    if (!this.currentStats) {
      return this.getEmptyStateContent();
    }

    const { isActive, totalTime, languages, fileCount } = this.currentStats;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NeruWake Statistics</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 20px;
            margin: 0;
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
        }
        .header {
            border-bottom: 1px solid var(--vscode-panel-border);
            padding-bottom: 15px;
            margin-bottom: 20px;
        }
        .status {
            display: inline-flex;
            align-items: center;
            padding: 4px 8px;
            border-radius: 3px;
            font-size: 12px;
            font-weight: 500;
        }
        .status.active {
            background-color: var(--vscode-testing-iconPassed);
            color: white;
        }
        .status.inactive {
            background-color: var(--vscode-testing-iconFailed);
            color: white;
        }
        .metric {
            margin: 10px 0;
        }
        .metric-label {
            font-weight: 500;
            color: var(--vscode-descriptionForeground);
        }
        .metric-value {
            font-size: 18px;
            font-weight: 600;
            margin-top: 2px;
        }
        .language-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 0;
            border-bottom: 1px solid var(--vscode-widget-border);
        }
        .language-name {
            font-weight: 500;
        }
        .language-time {
            color: var(--vscode-descriptionForeground);
        }
        .progress-bar {
            width: 100%;
            height: 4px;
            background-color: var(--vscode-progressBar-background);
            border-radius: 2px;
            margin: 4px 0;
        }
        .progress-fill {
            height: 100%;
            background-color: var(--vscode-progressBar-background);
            border-radius: 2px;
            transition: width 0.3s ease;
        }
    </style>
</head>
<body>
    <div class="header">
        <h2>Daily Statistics</h2>
        <div class="status ${isActive ? 'active' : 'inactive'}">
            ${isActive ? '● Active' : '○ Inactive'}
        </div>
    </div>

    <div class="metric">
        <div class="metric-label">Total Active Time</div>
        <div class="metric-value">${formatDuration(totalTime)}</div>
    </div>

    <div class="metric">
        <div class="metric-label">Files Worked On</div>
        <div class="metric-value">${fileCount}</div>
    </div>

    <div class="metric">
        <div class="metric-label">Languages (${languages.length})</div>
        <div class="languages">
            ${languages.map((lang: { language: string; time: number; percentage: number }) => `
                <div class="language-item">
                    <div>
                        <div class="language-name">${lang.language}</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${lang.percentage}%"></div>
                        </div>
                    </div>
                    <div class="language-time">${formatDuration(lang.time)}</div>
                </div>
            `).join('')}
        </div>
    </div>

    <script>
        // Add any interactive functionality here
        const vscode = acquireVsCodeApi();
        
        function refreshStats() {
            vscode.postMessage({ command: 'refresh' });
        }
        
        // Auto-refresh every 30 seconds
        setInterval(refreshStats, 30000);
    </script>
</body>
</html>`;
  }

  private getEmptyStateContent(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NeruWake Statistics</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 20px;
            margin: 0;
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            text-align: center;
        }
        .empty-state {
            margin-top: 50px;
        }
        .icon {
            font-size: 48px;
            margin-bottom: 20px;
            opacity: 0.5;
        }
        .message {
            color: var(--vscode-descriptionForeground);
            margin-bottom: 20px;
        }
        .button {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 3px;
            cursor: pointer;
            font-size: 14px;
        }
        .button:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
    </style>
</head>
<body>
    <div class="empty-state">
        <div class="icon">⏱️</div>
        <div class="message">No active tracking session</div>
        <button class="button" onclick="startTracking()">Start Tracking</button>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        function startTracking() {
            vscode.postMessage({ command: 'startSession' });
        }
    </script>
</body>
</html>`;
  }

  private refreshView(): void {
    // In a real VSCode extension, this would refresh the webview
    this.logger.debug('Statistics view refreshed');
  }
}
