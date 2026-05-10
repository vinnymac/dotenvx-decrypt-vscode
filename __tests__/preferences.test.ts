import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as vscode from 'vscode';
import { Preferences, preferences } from '../src/preferences.js';

describe('Preferences', () => {
  let mockGet: ReturnType<typeof vi.fn>;
  let mockUpdate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGet = vi.fn();
    mockUpdate = vi.fn(async () => {});
    vi.mocked(vscode.workspace.getConfiguration).mockReturnValue({
      get: mockGet,
      update: mockUpdate,
    } as ReturnType<typeof vscode.workspace.getConfiguration>);
  });

  describe('keys', () => {
    it.each([
      ['enableAutoReveal', 'dotenvx.enableAutoReveal'],
      ['displayAutoRevealCodeLens', 'dotenvx.displayAutoRevealCodeLens'],
      ['displayAutoRevealNavigationButton', 'dotenvx.displayAutoRevealNavigationButton'],
      ['displayCopyToClipboardButton', 'dotenvx.displayCopyToClipboardButton'],
      ['displaySetSecretButton', 'dotenvx.displaySetSecretButton'],
      ['displayContextMenuCopySecretOnLine', 'dotenvx.displayContextMenuCopySecretOnLine'],
      ['displayContextMenuDecryptSecretOnLine', 'dotenvx.displayContextMenuDecryptSecretOnLine'],
      ['displayContextMenuEncryptSecretOnLine', 'dotenvx.displayContextMenuEncryptSecretOnLine'],
      ['clipboardClearTimeoutSeconds', 'dotenvx.clipboardClearTimeoutSeconds'],
    ] as const)('keys.%s === %j', (key, expected) => {
      expect(Preferences.keys[key]).toBe(expected);
    });
  });

  describe('autoRevealToggle', () => {
    it.each([true, false] as const)('updates the global config with %s', async (value) => {
      await preferences.autoRevealToggle(value);
      expect(mockUpdate).toHaveBeenCalledWith(
        'dotenvx.enableAutoReveal',
        value,
        vscode.ConfigurationTarget.Global,
      );
    });
  });

  describe('boolean getters', () => {
    it.each([
      ['autoRevealEnabled', 'dotenvx.enableAutoReveal'],
      ['displayAutoRevealCodeLensEnabled', 'dotenvx.displayAutoRevealCodeLens'],
      ['displayAutoRevealNavigationButtonEnabled', 'dotenvx.displayAutoRevealNavigationButton'],
      ['displayCopyToClipboardButtonEnabled', 'dotenvx.displayCopyToClipboardButton'],
      ['displaySetSecretButtonEnabled', 'dotenvx.displaySetSecretButton'],
      ['displayContextMenuCopySecretOnLineEnabled', 'dotenvx.displayContextMenuCopySecretOnLine'],
      [
        'displayContextMenuDecryptSecretOnLineEnabled',
        'dotenvx.displayContextMenuDecryptSecretOnLine',
      ],
      [
        'displayContextMenuEncryptSecretOnLineEnabled',
        'dotenvx.displayContextMenuEncryptSecretOnLine',
      ],
    ] as const)('%s reads from config key %j and returns boolean', (getter, configKey) => {
      mockGet.mockImplementation((key: string) => (key === configKey ? true : undefined));
      expect(preferences[getter]).toBe(true);
      expect(mockGet).toHaveBeenCalledWith(configKey);
    });

    it('coerces truthy non-boolean values to true', () => {
      mockGet.mockReturnValue('yes');
      expect(preferences.autoRevealEnabled).toBe(true);
    });

    it('coerces falsy non-boolean values to false', () => {
      mockGet.mockReturnValue(0);
      expect(preferences.autoRevealEnabled).toBe(false);
    });

    it('returns false when config is undefined', () => {
      mockGet.mockReturnValue(undefined);
      expect(preferences.autoRevealEnabled).toBe(false);
    });
  });

  describe('clipboardClearTimeoutSeconds', () => {
    it('returns the configured value', () => {
      mockGet.mockReturnValue(60);
      expect(preferences.clipboardClearTimeoutSeconds).toBe(60);
    });

    it('defaults to 30 when undefined', () => {
      mockGet.mockReturnValue(undefined);
      expect(preferences.clipboardClearTimeoutSeconds).toBe(30);
    });

    it('returns 0 when set to 0', () => {
      mockGet.mockReturnValue(0);
      expect(preferences.clipboardClearTimeoutSeconds).toBe(0);
    });
  });
});
