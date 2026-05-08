import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as vscode from 'vscode';
import { LogService } from '../src/LogService.js';

// The module-level _outputChannel is created lazily on first use.
// We capture the mock channel returned by createOutputChannel.
const mockChannel = {
  appendLine: vi.fn(),
  show: vi.fn(),
  dispose: vi.fn(),
};

describe('LogService', () => {
  let logger: LogService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(vscode.window.createOutputChannel).mockReturnValue(
      mockChannel as unknown as ReturnType<typeof vscode.window.createOutputChannel>,
    );
    logger = new LogService();
    // Reset static log level to default for each test
    logger.setOutputLevel('INFO');
  });

  describe('level filtering', () => {
    it('logs info messages at INFO level', () => {
      logger.setOutputLevel('INFO');
      logger.info('hello');
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('hello'));
    });

    it('does not log debug messages at INFO level', () => {
      logger.setOutputLevel('INFO');
      logger.debug('debug msg');
      expect(mockChannel.appendLine).not.toHaveBeenCalled();
    });

    it('logs debug messages at DEBUG level', () => {
      logger.setOutputLevel('DEBUG');
      logger.debug('debug msg');
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('debug msg'));
    });

    it('does not log info messages at WARN level', () => {
      logger.setOutputLevel('WARN');
      logger.info('info msg');
      expect(mockChannel.appendLine).not.toHaveBeenCalled();
    });

    it('logs warn messages at WARN level', () => {
      logger.setOutputLevel('WARN');
      logger.warn('warning');
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('warning'));
    });

    it('does not log warn messages at ERROR level', () => {
      logger.setOutputLevel('ERROR');
      logger.warn('warning');
      expect(mockChannel.appendLine).not.toHaveBeenCalled();
    });

    it('logs error messages at ERROR level', () => {
      logger.setOutputLevel('ERROR');
      logger.error('bad thing');
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('bad thing'));
    });

    it('logs nothing at NONE level', () => {
      logger.setOutputLevel('NONE');
      logger.debug('d');
      logger.info('i');
      logger.warn('w');
      logger.error('e');
      expect(mockChannel.appendLine).not.toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('logs Error message and stack', () => {
      const err = new Error('test error');
      err.stack = 'Error: test error\n    at test.ts:1';
      logger.error('context', err);
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('test error'));
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('at test.ts:1'));
    });

    it('logs string errors directly', () => {
      logger.error('context', 'raw string error');
      expect(mockChannel.appendLine).toHaveBeenCalledWith('raw string error');
    });

    it('logs unknown errors as JSON', () => {
      logger.error('context', { code: 42 });
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('"code": 42'));
    });
  });

  describe('data logging', () => {
    it('logs additional data as JSON for info', () => {
      logger.info('msg', { key: 'value' });
      expect(mockChannel.appendLine).toHaveBeenCalledWith(
        expect.stringContaining('"key": "value"'),
      );
    });

    it('logs additional data as JSON for debug', () => {
      logger.setOutputLevel('DEBUG');
      logger.debug('msg', [1, 2, 3]);
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('['));
    });
  });

  describe('show', () => {
    it('calls show on the output channel', () => {
      logger.info('trigger channel creation');
      logger.show();
      expect(mockChannel.show).toHaveBeenCalled();
    });
  });

  describe('message format', () => {
    it('includes log level and timestamp in output', () => {
      logger.info('formatted message');
      expect(mockChannel.appendLine).toHaveBeenCalledWith(
        expect.stringMatching(/\["INFO" - .+\] formatted message/),
      );
    });
  });

  describe('static log level', () => {
    it('shares log level across instances', () => {
      const logger2 = new LogService();
      logger.setOutputLevel('ERROR');
      // logger2 should also be at ERROR level now
      logger2.info('should not appear');
      expect(mockChannel.appendLine).not.toHaveBeenCalled();
      logger2.error('should appear');
      expect(mockChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining('should appear'));
    });
  });
});
