import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as vscode from 'vscode';
import { ErrorHandler } from '../src/errorHandler.js';

describe('ErrorHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('handle', () => {
    it('shows error message for actionable errors', () => {
      ErrorHandler.handle(new Error('dotenvx binary not found'), 'checking');
      expect(vscode.window.showErrorMessage).toHaveBeenCalledWith('dotenvx binary not found');
    });

    it('does not show error message for non-actionable errors', () => {
      ErrorHandler.handle(new Error('some internal error'), 'checking');
      expect(vscode.window.showErrorMessage).not.toHaveBeenCalled();
    });

    it('handles string errors', () => {
      ErrorHandler.handle('file not found', 'loading');
      expect(vscode.window.showErrorMessage).toHaveBeenCalledWith('file not found');
    });

    it('handles unknown errors', () => {
      ErrorHandler.handle(42);
      // Non-actionable unknown error — should not show message
      expect(vscode.window.showErrorMessage).not.toHaveBeenCalled();
    });
  });

  describe('handleWithFallback', () => {
    it('returns the operation result on success', () => {
      const result = ErrorHandler.handleWithFallback(() => 42, 0);
      expect(result).toBe(42);
    });

    it('returns the fallback on error', () => {
      const result = ErrorHandler.handleWithFallback(() => {
        throw new Error('fail');
      }, 'default');
      expect(result).toBe('default');
    });
  });

  describe('handleAsyncWithFallback', () => {
    it('returns the operation result on success', async () => {
      const result = await ErrorHandler.handleAsyncWithFallback(async () => 42, 0);
      expect(result).toBe(42);
    });

    it('returns the fallback on rejection', async () => {
      const result = await ErrorHandler.handleAsyncWithFallback(async () => {
        throw new Error('async fail');
      }, 'default');
      expect(result).toBe('default');
    });
  });

  describe('showUserError', () => {
    it('delegates to vscode.window.showErrorMessage', () => {
      ErrorHandler.showUserError('Something broke', 'Retry', 'Cancel');
      expect(vscode.window.showErrorMessage).toHaveBeenCalledWith(
        'Something broke',
        'Retry',
        'Cancel',
      );
    });
  });

  describe('showUserWarning', () => {
    it('delegates to vscode.window.showWarningMessage', () => {
      ErrorHandler.showUserWarning('Watch out');
      expect(vscode.window.showWarningMessage).toHaveBeenCalledWith('Watch out');
    });
  });

  describe('createRetryableOperation', () => {
    it('returns result on first success', async () => {
      const op = vi.fn(async () => 'ok');
      const retryable = ErrorHandler.createRetryableOperation(op, 3, 0);
      const result = await retryable();
      expect(result).toBe('ok');
      expect(op).toHaveBeenCalledOnce();
    });

    it('retries on failure and succeeds on later attempt', async () => {
      let calls = 0;
      const op = vi.fn(async () => {
        calls++;
        if (calls < 3) {
          throw new Error('not yet');
        }
        return 'finally';
      });
      const retryable = ErrorHandler.createRetryableOperation(op, 3, 0);
      const result = await retryable();
      expect(result).toBe('finally');
      expect(op).toHaveBeenCalledTimes(3);
    });

    it('throws after exhausting retries', async () => {
      const op = vi.fn(async () => {
        throw new Error('always fails');
      });
      const retryable = ErrorHandler.createRetryableOperation(op, 2, 0);
      await expect(retryable()).rejects.toThrow('always fails');
      expect(op).toHaveBeenCalledTimes(2);
    });
  });
});
