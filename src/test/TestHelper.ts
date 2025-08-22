/**
 * Test utilities for NeruWake extension
 */

import { SessionModel } from '../models/SessionModel';
import { LanguageUsageModel } from '../models/LanguageUsageModel';
import { ActivityType, ThemeType } from '../models/types';
import { ConfigurationManager } from '../core/ConfigurationManager';
import { SessionManager } from '../core/SessionManager';

export class TestHelper {
  /**
   * Create a test session
   */
  public static createTestSession(userId: string = 'test-user'): SessionModel {
    const session = new SessionModel(userId);
    session.start();
    return session;
  }

  /**
   * Create test language usage
   */
  public static createTestLanguageUsage(
    sessionId: string,
    language: string = 'TypeScript'
  ): LanguageUsageModel {
    const usage = new LanguageUsageModel(sessionId, language);
    usage.addFile(`test.${language.toLowerCase()}`);
    usage.startTracking();
    
    // Simulate some time spent
    setTimeout(() => {
      usage.stopTracking();
    }, 100);
    
    return usage;
  }

  /**
   * Create test configuration
   */
  public static setupTestConfiguration(): void {
    const config = ConfigurationManager.getInstance();
    config.updateConfiguration({
      autoStart: false, // Don't auto-start in tests
      githubIntegration: {
        enabled: false,
        username: 'test-user',
        updateTime: '23:59'
      },
      theme: ThemeType.MINIMAL,
      timezone: 'UTC'
    });
  }

  /**
   * Clean up test data
   */
  public static cleanup(): void {
    const sessionManager = SessionManager.getInstance();
    if (sessionManager.getCurrentSession()) {
      sessionManager.endSession();
    }
  }

  /**
   * Assert helper for tests
   */
  public static assert(condition: boolean, message: string): void {
    if (!condition) {
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  /**
   * Async test runner
   */
  public static async runTest(
    testName: string,
    testFn: () => Promise<void> | void
  ): Promise<boolean> {
    try {
      console.log(`Running test: ${testName}`);
      await testFn();
      console.log(`✓ ${testName} passed`);
      return true;
    } catch (error) {
      console.error(`✗ ${testName} failed:`, error);
      return false;
    }
  }
}

/**
 * Basic tests for core functionality
 */
export class CoreTests {
  
  public static async runAllTests(): Promise<void> {
    console.log('Running NeruWake Core Tests...\n');
    
    const tests = [
      () => this.testSessionCreation(),
      () => this.testLanguageTracking(),
      () => this.testSessionManager(),
      () => this.testConfigurationManager()
    ];

    let passed = 0;
    let failed = 0;

    for (const test of tests) {
      const success = await TestHelper.runTest(test.name, test);
      if (success) {
        passed++;
      } else {
        failed++;
      }
    }

    console.log(`\nTest Results: ${passed} passed, ${failed} failed`);
    
    if (failed > 0) {
      throw new Error(`${failed} tests failed`);
    }
  }

  private static async testSessionCreation(): Promise<void> {
    TestHelper.setupTestConfiguration();
    
    const session = TestHelper.createTestSession();
    
    TestHelper.assert(session.id !== '', 'Session should have an ID');
    TestHelper.assert(session.userId === 'test-user', 'Session should have correct user ID');
    TestHelper.assert(session.getIsActive(), 'Session should be active after start');
    TestHelper.assert(session.wakeUpTime !== undefined, 'Session should record wake-up time');
    
    session.end();
    TestHelper.assert(!session.getIsActive(), 'Session should be inactive after end');
  }

  private static async testLanguageTracking(): Promise<void> {
    const session = TestHelper.createTestSession();
    const languageUsage = TestHelper.createTestLanguageUsage(session.id);
    
    TestHelper.assert(languageUsage.language === 'TypeScript', 'Should track correct language');
    TestHelper.assert(languageUsage.fileCount === 1, 'Should count files correctly');
    TestHelper.assert(languageUsage.sessionId === session.id, 'Should link to correct session');
    
    languageUsage.addFile('another-test.ts');
    TestHelper.assert(languageUsage.fileCount === 2, 'Should handle multiple files');
    
    session.end();
  }

  private static async testSessionManager(): Promise<void> {
    TestHelper.cleanup();
    
    const sessionManager = SessionManager.getInstance();
    
    TestHelper.assert(!sessionManager.getIsTracking(), 'Should not be tracking initially');
    TestHelper.assert(sessionManager.getCurrentSession() === null, 'Should have no current session');
    
    const session = sessionManager.startSession('test-user');
    TestHelper.assert(sessionManager.getIsTracking(), 'Should be tracking after start');
    TestHelper.assert(sessionManager.getCurrentSession() !== null, 'Should have current session');
    
    sessionManager.recordFileActivity('test.ts', ActivityType.FILE_EDIT);
    const stats = sessionManager.getSessionStatistics();
    TestHelper.assert(stats.fileCount >= 1, 'Should record file activity');
    
    sessionManager.endSession();
    TestHelper.assert(!sessionManager.getIsTracking(), 'Should stop tracking after end');
  }

  private static async testConfigurationManager(): Promise<void> {
    const config = ConfigurationManager.getInstance();
    
    const initialConfig = config.getConfiguration();
    TestHelper.assert(typeof initialConfig.autoStart === 'boolean', 'Should have autoStart setting');
    TestHelper.assert(typeof initialConfig.theme === 'string', 'Should have theme setting');
    
    config.set('autoStart', false);
    TestHelper.assert(config.get('autoStart') === false, 'Should update configuration');
    
    const errors = config.validateConfiguration();
    TestHelper.assert(Array.isArray(errors), 'Should return validation errors array');
    
    const exported = config.exportConfiguration();
    TestHelper.assert(typeof exported === 'string', 'Should export configuration as string');
  }
}

/**
 * Run tests if this file is executed directly
 */
if (typeof require !== 'undefined' && require.main === module) {
  CoreTests.runAllTests().catch(error => {
    console.error('Test suite failed:', error);
    process.exit(1);
  });
}
