import * as vscode from 'vscode';
import { LogService } from './LogService.js';
import { CONSTANTS } from './constants.js';

export class ErrorHandler {
  private static logger = new LogService();

  public static handle(error: unknown, context?: string): void {
    const message = this.extractErrorMessage(error);
    const fullMessage = context ? `${context}: ${message}` : message;

    this.logger.error(fullMessage, error);

    // Don't show generic errors to users unless they're actionable
    if (this.isUserActionable(error)) {
      vscode.window.showErrorMessage(message);
    }
  }

  public static handleWithFallback<T>(operation: () => T, fallback: T, context?: string): T {
    try {
      return operation();
    } catch (error) {
      this.handle(error, context);
      return fallback;
    }
  }

  public static async handleAsyncWithFallback<T>(
    operation: () => Promise<T>,
    fallback: T,
    context?: string,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      this.handle(error, context);
      return fallback;
    }
  }

  public static showUserError(message: string, ...actions: string[]): Thenable<string | undefined> {
    return vscode.window.showErrorMessage(message, ...actions);
  }

  public static showUserWarning(
    message: string,
    ...actions: string[]
  ): Thenable<string | undefined> {
    return vscode.window.showWarningMessage(message, ...actions);
  }

  private static extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    return 'An unknown error occurred';
  }

  private static isUserActionable(error: unknown): boolean {
    const message = this.extractErrorMessage(error);

    // These are errors that users can potentially act on
    const actionablePatterns = [
      CONSTANTS.MESSAGES.DOTENVX_NOT_FOUND,
      CONSTANTS.MESSAGES.UNSUPPORTED_VERSION,
      'permission',
      'access',
      'not found',
      'invalid',
    ];

    return actionablePatterns.some((pattern) =>
      message.toLowerCase().includes(pattern.toLowerCase()),
    );
  }

  public static createRetryableOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000,
  ): () => Promise<T> {
    return async (): Promise<T> => {
      let lastError: unknown;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          return await operation();
        } catch (error) {
          lastError = error;

          if (attempt === maxRetries) {
            break;
          }

          this.logger.warn(
            `Operation failed, retrying in ${delay}ms (attempt ${attempt}/${maxRetries})`,
            error,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      throw lastError;
    };
  }
}
