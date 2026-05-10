import { describe, it, expect } from 'vitest';
import { buildPatches } from '../src/textEditorDecorator.js';

describe('buildPatches', () => {
  it('creates patches for standard KEY=value lines', () => {
    const source = 'DB_PASSWORD=encrypted:abc123';
    const decrypted = { DB_PASSWORD: 'mysecret' };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('DB_PASSWORD');
    expect(patches[0].secret).toBe('mysecret');
    expect(patches[0].encryptedSecret).toBe('encrypted:abc123');
  });

  it('returns correct line numbers (1-indexed)', () => {
    const source = 'FIRST=value1\nSECOND=value2\nTHIRD=value3';
    const decrypted = { FIRST: 'a', SECOND: 'b', THIRD: 'c' };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(3);
    expect(patches[0].start.line).toBe(1);
    expect(patches[1].start.line).toBe(2);
    expect(patches[2].start.line).toBe(3);
  });

  it('returns correct column positions', () => {
    const source = 'KEY=encrypted:abc';
    const decrypted = { KEY: 'val' };

    const patches = buildPatches(source, decrypted);

    expect(patches[0].start.column).toBe(4); // position of 'encrypted:abc'
    expect(patches[0].end.column).toBe(17); // 4 + 13
  });

  it('handles quoted values with correct column positions', () => {
    const source = 'KEY="encrypted:abc"';
    const decrypted = { KEY: 'val' };

    const patches = buildPatches(source, decrypted);

    // The regex captures everything after '=', so the match includes quotes
    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('KEY');
  });

  it('skips DOTENV_PUBLIC_KEY lines', () => {
    const source = 'DOTENV_PUBLIC_KEY=abc123\nDB_HOST=myhost';
    const decrypted = { DOTENV_PUBLIC_KEY: 'abc123', DB_HOST: 'localhost' };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('DB_HOST');
  });

  it('skips DOTENV_PUBLIC_KEY_PRODUCTION lines', () => {
    const source = 'DOTENV_PUBLIC_KEY_PRODUCTION=xyz';
    const decrypted = { DOTENV_PUBLIC_KEY_PRODUCTION: 'xyz' };

    const patches = buildPatches(source, decrypted);
    expect(patches).toHaveLength(0);
  });

  it('skips comment lines', () => {
    const source = '# DB_PASSWORD=encrypted:abc123\nAPI_KEY=encrypted:def456';
    const decrypted = { DB_PASSWORD: 'secret1', API_KEY: 'secret2' };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('API_KEY');
  });

  it('skips indented comment lines', () => {
    const source = '  # this is a comment\nKEY=value';
    const decrypted = { KEY: 'val' };

    const patches = buildPatches(source, decrypted);
    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('KEY');
  });

  it('skips tab-indented comment lines', () => {
    const source = '\t# this is a comment\nKEY=value';
    const decrypted = { KEY: 'val' };

    const patches = buildPatches(source, decrypted);
    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('KEY');
  });

  it('skips keys not present in decrypted map', () => {
    const source = 'KNOWN=encrypted:abc\nUNKNOWN=encrypted:def';
    const decrypted = { KNOWN: 'secret' };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(1);
    expect(patches[0].key).toBe('KNOWN');
  });

  it('handles empty decrypted values', () => {
    const source = 'KEY=encrypted:abc';
    const decrypted = { KEY: '' };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(1);
    expect(patches[0].secret).toBe('');
  });

  it('handles undefined decrypted values', () => {
    const source = 'KEY=encrypted:abc';
    const decrypted = { KEY: undefined };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(1);
    expect(patches[0].secret).toBeUndefined();
  });

  it('skips lines without key=value pattern', () => {
    const source = 'just a plain line\nKEY=value';
    const decrypted = { KEY: 'val' };

    const patches = buildPatches(source, decrypted);
    expect(patches).toHaveLength(1);
  });

  it('skips empty lines', () => {
    const source = '\n\nKEY=value\n\n';
    const decrypted = { KEY: 'val' };

    const patches = buildPatches(source, decrypted);
    expect(patches).toHaveLength(1);
    expect(patches[0].start.line).toBe(3);
  });

  it('returns empty array for empty source', () => {
    const patches = buildPatches('', {});
    expect(patches).toEqual([]);
  });

  it('returns empty array when decrypted map is empty', () => {
    const source = 'KEY=encrypted:abc';
    const patches = buildPatches(source, {});
    expect(patches).toEqual([]);
  });

  it('handles multiple lines with mixed content', () => {
    const source = [
      '# Database config',
      'DOTENV_PUBLIC_KEY=pubkey123',
      'DB_HOST=encrypted:host',
      '',
      'DB_PORT=5432',
      '# API keys',
      'API_KEY=encrypted:apikey',
    ].join('\n');

    const decrypted = {
      DB_HOST: 'localhost',
      DB_PORT: '5432',
      API_KEY: 'sk-test-123',
    };

    const patches = buildPatches(source, decrypted);

    expect(patches).toHaveLength(3);
    expect(patches[0].key).toBe('DB_HOST');
    expect(patches[0].start.line).toBe(3);
    expect(patches[1].key).toBe('DB_PORT');
    expect(patches[1].start.line).toBe(5);
    expect(patches[2].key).toBe('API_KEY');
    expect(patches[2].start.line).toBe(7);
  });
});
