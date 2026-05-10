import { describe, it, expect } from 'vitest';
import { CONSTANTS } from '../src/constants.js';

describe('CONSTANTS.REGEX', () => {
  describe('ENV_KEY', () => {
    it.each([
      ['DB_PASSWORD', true],
      ['_KEY', true],
      ['KEY_123', true],
      ['A', true],
      ['123KEY', false],
      ['', false],
      ['MY KEY', false],
      ['!!!DB_PASS!!!', false],
      ['MY-KEY', false],
      ['KEY=value', false],
    ])('ENV_KEY.test(%j) → %s', (input, expected) => {
      expect(CONSTANTS.REGEX.ENV_KEY.test(input)).toBe(expected);
    });
  });

  describe('ENV_VAR', () => {
    it.each([
      ['KEY=value', 'KEY'],
      ['_KEY=value', '_KEY'],
      ['KEY=', 'KEY'],
      ['KEY_123=abc', 'KEY_123'],
    ])('ENV_VAR.exec(%j) captures key %j', (input, expectedKey) => {
      const match = CONSTANTS.REGEX.ENV_VAR.exec(input);
      expect(match).not.toBeNull();
      expect(match![1]).toBe(expectedKey);
    });

    it.each([['just a comment'], ['=value'], ['']])('ENV_VAR.exec(%j) returns null', (input) => {
      expect(CONSTANTS.REGEX.ENV_VAR.exec(input)).toBeNull();
    });
  });

  describe('ENV_VAR_WITH_VALUE', () => {
    it.each([
      ['KEY=myvalue', 'KEY', 'myvalue'],
      ['KEY="myvalue"', 'KEY', 'myvalue'],
      ["KEY='myvalue'", 'KEY', 'myvalue'],
      ['KEY=abc=def', 'KEY', 'abc=def'],
      ['DB_URL="postgres://host:5432/db"', 'DB_URL', 'postgres://host:5432/db'],
    ])('ENV_VAR_WITH_VALUE.exec(%j) captures [%j, %j]', (input, expectedKey, expectedValue) => {
      const match = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec(input);
      expect(match).not.toBeNull();
      expect(match![1]).toBe(expectedKey);
      expect(match![2]).toBe(expectedValue);
    });
  });

  describe('ENCRYPTED_VALUE', () => {
    it.each([
      ['encrypted:abc123def', true],
      ['encrypted:BFvT3KpM+RQCPRAnJHFOkdLaTwQdCM0=', true],
      ['plaintext', false],
      ['encrypt:abc', false],
      ['encrypted:', false],
    ])('ENCRYPTED_VALUE.test(%j) → %s', (input, expected) => {
      expect(CONSTANTS.REGEX.ENCRYPTED_VALUE.test(input)).toBe(expected);
    });
  });

  describe('PUBLIC_KEY', () => {
    it.each([
      ['DOTENV_PUBLIC_KEY', true],
      ['DOTENV_PUBLIC_KEY_PRODUCTION', true],
      ['DOTENV_PUBLIC_KEY_CI', true],
      ['MY_DOTENV_PUBLIC_KEY', false],
      ['DB_PASSWORD', false],
    ])('PUBLIC_KEY.test(%j) → %s', (input, expected) => {
      expect(CONSTANTS.REGEX.PUBLIC_KEY.test(input)).toBe(expected);
    });
  });
});

describe('CONSTANTS.FILE_PATTERNS', () => {
  it('EXCLUDED_FILES contains exactly the expected files', () => {
    expect(CONSTANTS.FILE_PATTERNS.EXCLUDED_FILES).toEqual(['.env.keys', '.env.vault']);
  });
});

describe('CONSTANTS.COMMANDS', () => {
  it('all command IDs start with dotenvx.', () => {
    for (const [, value] of Object.entries(CONSTANTS.COMMANDS)) {
      expect(value).toMatch(/^dotenvx\./);
    }
  });
});
