import { describe, it, expect } from 'vitest';
import { CONSTANTS } from '../src/constants.js';

describe('CONSTANTS.REGEX', () => {
  describe('ENV_KEY', () => {
    it('matches simple key', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('DB_PASSWORD')).toBe(true);
    });

    it('matches underscore-prefixed key', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('_KEY')).toBe(true);
    });

    it('matches key with numbers', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('KEY_123')).toBe(true);
    });

    it('matches single letter key', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('A')).toBe(true);
    });

    it('does not match key starting with number', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('123KEY')).toBe(false);
    });

    it('does not match empty string', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('')).toBe(false);
    });

    it('does not match string with spaces', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('MY KEY')).toBe(false);
    });

    it('does not match string with special characters', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('!!!DB_PASS!!!')).toBe(false);
    });

    it('does not match string with hyphens', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('MY-KEY')).toBe(false);
    });

    it('does not match key=value format', () => {
      expect(CONSTANTS.REGEX.ENV_KEY.test('KEY=value')).toBe(false);
    });
  });

  describe('ENV_VAR', () => {
    it('matches KEY=value', () => {
      const match = CONSTANTS.REGEX.ENV_VAR.exec('KEY=value');
      expect(match).not.toBeNull();
      expect(match![1]).toBe('KEY');
    });

    it('matches _KEY=value', () => {
      const match = CONSTANTS.REGEX.ENV_VAR.exec('_KEY=value');
      expect(match).not.toBeNull();
      expect(match![1]).toBe('_KEY');
    });

    it('matches KEY= (empty value)', () => {
      const match = CONSTANTS.REGEX.ENV_VAR.exec('KEY=');
      expect(match).not.toBeNull();
      expect(match![1]).toBe('KEY');
    });

    it('does not match lines without equals sign', () => {
      expect(CONSTANTS.REGEX.ENV_VAR.exec('just a comment')).toBeNull();
    });

    it('does not match bare equals sign', () => {
      expect(CONSTANTS.REGEX.ENV_VAR.exec('=value')).toBeNull();
    });
  });

  describe('ENV_VAR_WITH_VALUE', () => {
    it('captures key and unquoted value', () => {
      const match = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec('KEY=myvalue');
      expect(match).not.toBeNull();
      expect(match![1]).toBe('KEY');
      expect(match![2]).toBe('myvalue');
    });

    it('captures key and double-quoted value', () => {
      const match = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec('KEY="myvalue"');
      expect(match).not.toBeNull();
      expect(match![1]).toBe('KEY');
      expect(match![2]).toBe('myvalue');
    });

    it('captures key and single-quoted value', () => {
      const match = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec("KEY='myvalue'");
      expect(match).not.toBeNull();
      expect(match![1]).toBe('KEY');
      expect(match![2]).toBe('myvalue');
    });

    it('handles values containing equals signs', () => {
      const match = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec('KEY=abc=def');
      expect(match).not.toBeNull();
      expect(match![1]).toBe('KEY');
      expect(match![2]).toBe('abc=def');
    });
  });

  describe('ENCRYPTED_VALUE', () => {
    it('matches encrypted: prefix', () => {
      expect(CONSTANTS.REGEX.ENCRYPTED_VALUE.test('encrypted:abc123def')).toBe(true);
    });

    it('does not match plain text', () => {
      expect(CONSTANTS.REGEX.ENCRYPTED_VALUE.test('plaintext')).toBe(false);
    });

    it('does not match partial prefix', () => {
      expect(CONSTANTS.REGEX.ENCRYPTED_VALUE.test('encrypt:abc')).toBe(false);
    });

    it('does not match encrypted: with nothing after', () => {
      expect(CONSTANTS.REGEX.ENCRYPTED_VALUE.test('encrypted:')).toBe(false);
    });
  });

  describe('PUBLIC_KEY', () => {
    it('matches DOTENV_PUBLIC_KEY', () => {
      expect(CONSTANTS.REGEX.PUBLIC_KEY.test('DOTENV_PUBLIC_KEY')).toBe(true);
    });

    it('matches DOTENV_PUBLIC_KEY_PRODUCTION', () => {
      expect(CONSTANTS.REGEX.PUBLIC_KEY.test('DOTENV_PUBLIC_KEY_PRODUCTION')).toBe(true);
    });

    it('matches DOTENV_PUBLIC_KEY_CI', () => {
      expect(CONSTANTS.REGEX.PUBLIC_KEY.test('DOTENV_PUBLIC_KEY_CI')).toBe(true);
    });

    it('does not match MY_DOTENV_PUBLIC_KEY', () => {
      expect(CONSTANTS.REGEX.PUBLIC_KEY.test('MY_DOTENV_PUBLIC_KEY')).toBe(false);
    });

    it('does not match DB_PASSWORD', () => {
      expect(CONSTANTS.REGEX.PUBLIC_KEY.test('DB_PASSWORD')).toBe(false);
    });
  });
});

describe('CONSTANTS.FILE_PATTERNS', () => {
  it('EXCLUDED_FILES contains .env.keys', () => {
    const excluded: readonly string[] = CONSTANTS.FILE_PATTERNS.EXCLUDED_FILES;
    expect(excluded).toContain('.env.keys');
  });

  it('EXCLUDED_FILES contains .env.vault', () => {
    const excluded: readonly string[] = CONSTANTS.FILE_PATTERNS.EXCLUDED_FILES;
    expect(excluded).toContain('.env.vault');
  });
});
