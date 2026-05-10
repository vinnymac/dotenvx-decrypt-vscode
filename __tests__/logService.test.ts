import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as vscode from 'vscode';
import { LogService } from '../src/LogService.js';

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
    logger.setOutputLevel('INFO');
  });

  afterEach(() => {
    logger.setOutputLevel('INFO');
  });

  describe('level filtering', () => {
    it.each([
      ['DEBUG', 'debug', true],
      ['DEBUG', 'info', true],
      ['DEBUG', 'warn', true],
      ['DEBUG', 'error', true],
      ['INFO', 'debug', false],
      ['INFO', 'info', true],
      ['INFO', 'warn', true],
      ['INFO', 'error', true],
      ['WARN', 'debug', false],
      ['WARN', 'info', false],
      ['WARN', 'warn', true],
      ['WARN', 'error', true],
      ['ERROR', 'debug', false],
      ['ERROR', 'info', false],
      ['ERROR', 'warn', false],
      ['ERROR', 'error', true],
      ['NONE', 'debug', false],
      ['NONE', 'info', false],
      ['NONE', 'warn', false],
      ['NONE', 'error', false],
    ] as const)('at %s level, %s() %s', (level, method, shouldLog) => {
      logger.setOutputLevel(level);
      logger[method]('test message');
      if (shouldLog) {
        expect(mockChannel.appendLine).toHaveBeenCalledWith(
          expect.stringContaining('test message'),
        );
      } else {
        expect(mockChannel.appendLine).not.toHaveBeenCalled();
      }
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
