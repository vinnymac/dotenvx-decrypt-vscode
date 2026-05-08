import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as util from 'node:util';

// Create a mock execFile with a custom promisify symbol so that
// util.promisify(execFile) returns our controllable async version.
const execFileMock = vi.fn();
const execFileAsyncMock = vi.fn();
execFileMock[util.promisify.custom] = execFileAsyncMock;

vi.mock('node:child_process', () => ({
  execFile: execFileMock,
}));

vi.mock('../src/findDotenvxBinaryPath.js', () => ({
  findDotenvxBinaryPath: vi.fn(async () => '/usr/local/bin/dotenvx'),
}));

// Must import after mocks are set up
const { dotenvxCommand } = await import('../src/command.js');

function mockExecFile(stdout: string, stderr = '') {
  execFileAsyncMock.mockResolvedValue({
    stdout: { toString: () => stdout },
    stderr: { toString: () => stderr },
  });
}

function mockExecFileError(error: Error) {
  execFileAsyncMock.mockRejectedValue(error);
}

describe('DotenvxCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dotenvxCommand.invalidateBinaryCache();
  });

  describe('isSupportedFile', () => {
    it('returns true for .env', () => {
      expect(dotenvxCommand.isSupportedFile('.env')).toBe(true);
    });

    it('returns true for .env.production', () => {
      expect(dotenvxCommand.isSupportedFile('.env.production')).toBe(true);
    });

    it('returns true for .env.local', () => {
      expect(dotenvxCommand.isSupportedFile('.env.local')).toBe(true);
    });

    it('returns false for .env.keys', () => {
      expect(dotenvxCommand.isSupportedFile('.env.keys')).toBe(false);
    });

    it('returns false for .env.vault', () => {
      expect(dotenvxCommand.isSupportedFile('.env.vault')).toBe(false);
    });

    it('returns false for package.json', () => {
      expect(dotenvxCommand.isSupportedFile('package.json')).toBe(false);
    });

    it('returns false for .envrc', () => {
      expect(dotenvxCommand.isSupportedFile('.envrc')).toBe(false);
    });

    it('returns false for readme.md', () => {
      expect(dotenvxCommand.isSupportedFile('readme.md')).toBe(false);
    });
  });

  describe('checkVersion', () => {
    it('returns version string on success', async () => {
      mockExecFile('1.58.0');
      const version = await dotenvxCommand.checkVersion();
      expect(version).toBe('1.58.0');
    });

    it('returns empty string on exec failure', async () => {
      mockExecFileError(new Error('not found'));
      const version = await dotenvxCommand.checkVersion();
      expect(version).toBe('');
    });
  });

  describe('checkVersionSupported', () => {
    it('returns true for version 1.x', async () => {
      mockExecFile('1.58.0');
      expect(await dotenvxCommand.checkVersionSupported()).toBe(true);
    });

    it('returns true for version 2.x', async () => {
      mockExecFile('2.0.0');
      expect(await dotenvxCommand.checkVersionSupported()).toBe(true);
    });

    it('returns false for version 0.x', async () => {
      mockExecFile('0.44.0');
      expect(await dotenvxCommand.checkVersionSupported()).toBe(false);
    });

    it('returns false when version check fails', async () => {
      mockExecFileError(new Error('not found'));
      expect(await dotenvxCommand.checkVersionSupported()).toBe(false);
    });
  });

  describe('getDecrypted', () => {
    it('returns parsed JSON on success', async () => {
      mockExecFile('{"DB_HOST":"localhost","DB_PORT":"5432"}');
      const result = await dotenvxCommand.getDecrypted('/path/to/.env');
      expect(result.success).toEqual({ DB_HOST: 'localhost', DB_PORT: '5432' });
    });

    it('returns failure when exec returns empty', async () => {
      mockExecFile('');
      const result = await dotenvxCommand.getDecrypted('/path/to/.env');
      expect(result.failure).toBeDefined();
    });

    it('returns failure on exec error', async () => {
      mockExecFileError(new Error('private key missing'));
      const result = await dotenvxCommand.getDecrypted('/path/to/.env');
      expect(result.failure).toBe('private key missing');
    });
  });

  describe('getSecretForKey', () => {
    it('returns success with the secret value', async () => {
      mockExecFile('mysecretvalue');
      const result = await dotenvxCommand.getSecretForKey('DB_PASSWORD', '/path/to/.env');
      expect(result.success).toBe('mysecretvalue');
    });

    it('returns failure on error', async () => {
      mockExecFileError(new Error('key not found'));
      const result = await dotenvxCommand.getSecretForKey('MISSING', '/path/to/.env');
      expect(result.failure).toBe('key not found');
    });
  });

  describe('encrypt', () => {
    it('returns result on success', async () => {
      mockExecFile('encrypted successfully');
      const result = await dotenvxCommand.encrypt('/path/to/.env');
      expect(result).toBe('encrypted successfully');
    });

    it('returns null on failure', async () => {
      mockExecFileError(new Error('encryption failed'));
      const result = await dotenvxCommand.encrypt('/path/to/.env');
      expect(result).toBeNull();
    });
  });

  describe('setSecretForKey', () => {
    it('returns result on success', async () => {
      mockExecFile('set DB_PASSWORD');
      const result = await dotenvxCommand.setSecretForKey('DB_PASSWORD', 'secret', '/path/to/.env');
      expect(result).toBe('set DB_PASSWORD');
    });

    it('returns null on failure', async () => {
      mockExecFileError(new Error('set failed'));
      const result = await dotenvxCommand.setSecretForKey('DB_PASSWORD', 'secret', '/path/to/.env');
      expect(result).toBeNull();
    });
  });

  describe('invalidateBinaryCache', () => {
    it('does not throw when called', () => {
      expect(() => dotenvxCommand.invalidateBinaryCache()).not.toThrow();
    });
  });
});
