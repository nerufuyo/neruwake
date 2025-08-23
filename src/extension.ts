/**
 * VSCode extension entry point with real VSCode API integration
 */

import * as vscode from 'vscode';
import { NeruWakeExtension } from './NeruWakeExtension';
import { Logger } from './utils/Logger';

let extension: NeruWakeExtension | undefined;

/**
 * This method is called when the extension is activated
 */
export async function activate(context: vscode.ExtensionContext) {
  const logger = Logger.getInstance();
  logger.info('NeruWake extension is being activated...');

  try {
    // Initialize the main extension
    extension = new NeruWakeExtension(context);
    await extension.activate();

    logger.info('NeruWake extension activated successfully');
  } catch (error) {
    logger.error('Failed to activate NeruWake extension', error as Error);
    vscode.window.showErrorMessage('Failed to activate NeruWake extension. Please check the logs.');
    throw error;
  }
}

/**
 * This method is called when the extension is deactivated
 */
export async function deactivate() {
  const logger = Logger.getInstance();
  logger.info('NeruWake extension is being deactivated...');

  try {
    if (extension) {
      await extension.deactivate();
      extension = undefined;
    }
    logger.info('NeruWake extension deactivated successfully');
  } catch (error) {
    logger.error('Error during extension deactivation', error as Error);
  }
}
