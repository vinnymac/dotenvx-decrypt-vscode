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
    it.each([
      ['.env', true],
      ['.env.production', true],
      ['.env.local', true],
      ['.env.staging', true],
      ['.env.keys', false],
      ['.env.vault', false],
      ['package.json', false],
      ['.envrc', false],
      ['.environ', false],
      ['readme.md', false],
    ])('isSupportedFile(%j) → %s', (filename, expected) => {
      expect(dotenvxCommand.isSupportedFile(filename)).toBe(expected);
    });
  });

  describe('checkVersion', () => {
    it('returns version string on success', async () => {
      mockExecFile('1.58.0');
      expect(await dotenvxCommand.checkVersion()).toBe('1.58.0');
    });

    it('returns empty string on exec failure', async () => {
      mockExecFileError(new Error('not found'));
      expect(await dotenvxCommand.checkVersion()).toBe('');
    });
  });

  describe('checkVersionSupported', () => {
    it.each([
      ['1.58.0', true],
      ['2.0.0', true],
      ['1.0.0', true],
      ['0.44.0', false],
    ])('returns correct result for version %s → %s', async (version, expected) => {
      mockExecFile(version);
      expect(await dotenvxCommand.checkVersionSupported()).toBe(expected);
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

    it('returns specific failure message when exec returns empty', async () => {
      mockExecFile('');
      const result = await dotenvxCommand.getDecrypted('/path/to/.env');
      expect(result.failure).toBe('Failed to decrypt /path/to/.env.');
    });

    it('returns failure with error message on exec error', async () => {
      mockExecFileError(new Error('private key missing'));
      const result = await dotenvxCommand.getDecrypted('/path/to/.env');
      expect(result.failure).toBe('private key missing');
    });

    it('returns failure when response is malformed JSON', async () => {
      mockExecFile('{not valid json}');
      const result = await dotenvxCommand.getDecrypted('/path/to/.env');
      expect(result.failure).toBeDefined();
      expect(result.success).toBeUndefined();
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

    it('passes --key flag when key is provided', async () => {
      mockExecFile('encrypted');
      await dotenvxCommand.encrypt('/path/to/.env', 'DB_PASSWORD');
      expect(execFileAsyncMock).toHaveBeenCalledWith('/usr/local/bin/dotenvx', [
        'encrypt',
        '--key',
        'DB_PASSWORD',
        '-f',
        '/path/to/.env',
      ]);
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

    it('passes --plain flag when encrypt is false', async () => {
      mockExecFile('set DB_PASSWORD');
      await dotenvxCommand.setSecretForKey('DB_PASSWORD', 'secret', '/path/to/.env', false);
      expect(execFileAsyncMock).toHaveBeenCalledWith('/usr/local/bin/dotenvx', [
        'set',
        'DB_PASSWORD',
        'secret',
        '-f',
        '/path/to/.env',
        '--plain',
      ]);
    });

    it('returns null on failure', async () => {
      mockExecFileError(new Error('set failed'));
      const result = await dotenvxCommand.setSecretForKey('DB_PASSWORD', 'secret', '/path/to/.env');
      expect(result).toBeNull();
    });
  });
});
