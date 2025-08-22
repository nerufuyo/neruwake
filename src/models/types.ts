/**
 * Core data models for NeruWake extension
 */

export interface Session {
  id: string;
  userId: string;
  date: string;
  wakeUpTime?: Date;
  totalActiveTime: number; // in minutes
  createdAt: Date;
}

export interface LanguageUsage {
  id: string;
  sessionId: string;
  language: string;
  timeSpent: number; // in minutes
  fileCount: number;
  createdAt: Date;
}

export interface UserPreferences {
  userId: string;
  githubUsername?: string;
  githubToken?: string;
  selectedTheme: ThemeType;
  dailyUpdateTime: string;
  timezone: string;
  lastGithubUpdate?: Date;
  autoUpdateEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActivityEvent {
  timestamp: Date;
  type: ActivityType;
  fileName?: string;
  language?: string;
  duration?: number;
}

export interface DailyStatistics {
  date: string;
  totalActiveTime: number;
  wakeUpTime?: Date;
  languages: LanguageStatistic[];
  fileCount: number;
  sessionCount: number;
}

export interface LanguageStatistic {
  language: string;
  timeSpent: number;
  fileCount: number;
  percentage: number;
}

export interface GitHubProfile {
  username: string;
  repository: string;
  content: string;
  theme: ThemeType;
  lastUpdate: Date;
}

export enum ActivityType {
  SESSION_START = 'session_start',
  SESSION_END = 'session_end',
  FILE_OPEN = 'file_open',
  FILE_EDIT = 'file_edit',
  FILE_SAVE = 'file_save',
  IDLE_START = 'idle_start',
  IDLE_END = 'idle_end'
}

export enum ThemeType {
  MINIMAL = 'minimal',
  DARK = 'dark',
  GRADIENT = 'gradient',
  PROFESSIONAL = 'professional',
  ANIMATED = 'animated'
}

export interface ExtensionConfiguration {
  autoStart: boolean;
  githubIntegration: {
    enabled: boolean;
    username: string;
    updateTime: string;
  };
  theme: ThemeType;
  timezone: string;
}

export interface DatabaseConfig {
  supabaseUrl: string;
  supabaseKey: string;
}

export interface GitHubConfig {
  token?: string;
  apiUrl: string;
  rateLimit: {
    requestsPerHour: number;
    remaining: number;
    resetTime: Date;
  };
}
