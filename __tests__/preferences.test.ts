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
    it('has correct key for enableAutoReveal', () => {
      expect(Preferences.keys.enableAutoReveal).toBe('dotenvx.enableAutoReveal');
    });

    it('has correct key for displayAutoRevealCodeLens', () => {
      expect(Preferences.keys.displayAutoRevealCodeLens).toBe('dotenvx.displayAutoRevealCodeLens');
    });
  });

  describe('autoRevealToggle', () => {
    it('updates the global config with true', async () => {
      await preferences.autoRevealToggle(true);
      expect(mockUpdate).toHaveBeenCalledWith(
        'dotenvx.enableAutoReveal',
        true,
        vscode.ConfigurationTarget.Global,
      );
    });

    it('updates the global config with false', async () => {
      await preferences.autoRevealToggle(false);
      expect(mockUpdate).toHaveBeenCalledWith(
        'dotenvx.enableAutoReveal',
        false,
        vscode.ConfigurationTarget.Global,
      );
    });
  });

  describe('boolean getters', () => {
    it('autoRevealEnabled returns true when config is true', () => {
      mockGet.mockReturnValue(true);
      expect(preferences.autoRevealEnabled).toBe(true);
    });

    it('autoRevealEnabled returns false when config is undefined', () => {
      mockGet.mockReturnValue(undefined);
      expect(preferences.autoRevealEnabled).toBe(false);
    });

    it('autoRevealEnabled returns false when config is false', () => {
      mockGet.mockReturnValue(false);
      expect(preferences.autoRevealEnabled).toBe(false);
    });

    it('displayAutoRevealCodeLensEnabled reads from config', () => {
      mockGet.mockReturnValue(true);
      expect(preferences.displayAutoRevealCodeLensEnabled).toBe(true);
    });

    it('displayAutoRevealNavigationButtonEnabled reads from config', () => {
      mockGet.mockReturnValue(false);
      expect(preferences.displayAutoRevealNavigationButtonEnabled).toBe(false);
    });

    it('displayCopyToClipboardButtonEnabled reads from config', () => {
      mockGet.mockReturnValue(true);
      expect(preferences.displayCopyToClipboardButtonEnabled).toBe(true);
    });

    it('displaySetSecretButtonEnabled reads from config', () => {
      mockGet.mockReturnValue(true);
      expect(preferences.displaySetSecretButtonEnabled).toBe(true);
    });

    it('displayContextMenuCopySecretOnLineEnabled reads from config', () => {
      mockGet.mockReturnValue(true);
      expect(preferences.displayContextMenuCopySecretOnLineEnabled).toBe(true);
    });

    it('displayContextMenuDecryptSecretOnLineEnabled reads from config', () => {
      mockGet.mockReturnValue(false);
      expect(preferences.displayContextMenuDecryptSecretOnLineEnabled).toBe(false);
    });

    it('displayContextMenuEncryptSecretOnLineEnabled reads from config', () => {
      mockGet.mockReturnValue(true);
      expect(preferences.displayContextMenuEncryptSecretOnLineEnabled).toBe(true);
    });

    it('coerces truthy non-boolean values to true', () => {
      mockGet.mockReturnValue('yes');
      expect(preferences.autoRevealEnabled).toBe(true);
    });

    it('coerces falsy non-boolean values to false', () => {
      mockGet.mockReturnValue(0);
      expect(preferences.autoRevealEnabled).toBe(false);
    });
  });
});
