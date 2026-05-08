import * as vscode from 'vscode';
import * as util from 'node:util';
import * as cp from 'node:child_process';

import { findDotenvxBinaryPath } from './findDotenvxBinaryPath.js';
import { LogService } from './LogService.js';
import { CONSTANTS } from './constants.js';

const execFileAsync = util.promisify(cp.execFile);

export type Result<TSuccess, TFailure> =
  | { success: TSuccess; failure?: undefined }
  | { success?: undefined; failure: TFailure };

class DotenvxCommand {
  private logger = new LogService();
  private dotenvxPath: string | null = null;
  private get binaryPath() {
    return (async () => {
      if (this.dotenvxPath) {
        return this.dotenvxPath;
      }
      this.dotenvxPath = await findDotenvxBinaryPath();
      if (!this.dotenvxPath) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.DOTENVX_NOT_FOUND);
        throw new Error('dotenvx binary not found');
      }
      return this.dotenvxPath;
    })();
  }

  /**
   * Invalidate the cached binary path, forcing a fresh lookup on next use.
   */
  public invalidateBinaryCache(): void {
    this.dotenvxPath = null;
  }

  /**
   * Execute a dotenvx command
   */
  private async dotenvxExec(...commands: string[]) {
    const { stdout, stderr } = await execFileAsync(await this.binaryPath, commands);
    if (stderr) {
      this.logger.warn('dotenvx stderr output', stderr);
    }
    return stdout.toString().trim();
  }

  /**
   * Run: dotenvx get -f .env
   */
  public async getDecrypted(
    filePath: string,
  ): Promise<Result<Record<string, string | undefined>, string>> {
    try {
      const result = await this.dotenvxExec('get', '-f', filePath);
      if (!result) {
        return { failure: `Failed to decrypt ${filePath}.` };
      }
      return { success: JSON.parse(result) };
    } catch (error) {
      this.logger.error(`Failed to get decrypted envs at ${filePath}`, error);
      if (error instanceof Error) {
        return { failure: error.message };
      }
      return { failure: 'Unknown error' };
    }
  }

  /**
   * Run: dotenvx version
   */
  public async checkVersion() {
    try {
      const version = await this.dotenvxExec('--version');
      if (version) {
        return version;
      }
    } catch (error) {
      this.logger.error('Failed to call dotenvx version', error);
    }
    return '';
  }

  /**
   * Check the version of dotenvx is 1.0.0 or higher
   */
  public async checkVersionSupported() {
    const version = await this.checkVersion();
    this.logger.debug(`Dotenvx Version: ${version}`);
    return Boolean(version) && parseInt(version.split('.')[0], 10) >= 1;
  }

  /**
   * Run: dotenvx encrypt
   */
  public async encrypt(filePath: string, key?: string) {
    try {
      const args = ['encrypt'];
      if (key) {
        args.push('--key', key);
      }
      args.push('-f', filePath);
      const result = await this.dotenvxExec(...args);
      return result;
    } catch (error) {
      this.logger.error(`Failed to encrypt secret ${key} at ${filePath}`, error);
      if (error instanceof Error) {
        vscode.window.showErrorMessage(error.message);
      }
      return null;
    }
  }

  /**
   * Run: dotenvx set [key] [secret] -f [filePath]
   */
  public async setSecretForKey(key: string, secret: string, filePath: string, encrypt = true) {
    try {
      const args = ['set', key, secret, '-f', filePath];
      if (!encrypt) {
        args.push('--plain');
      }
      const result = await this.dotenvxExec(...args);
      return result;
    } catch (error) {
      this.logger.error(`Failed to set secret ${key} at ${filePath}`, error);
      if (error instanceof Error) {
        vscode.window.showErrorMessage(error.message);
      }
      return null;
    }
  }

  /**
   * Run: dotenvx get [key] -f [filePath]
   */
  public async getSecretForKey(key: string, filePath: string): Promise<Result<string, string>> {
    try {
      const result = await this.dotenvxExec('get', key, '-f', filePath);
      return { success: result };
    } catch (error) {
      this.logger.error(`Failed to get secret ${key} at ${filePath}`, error);
      if (error instanceof Error) {
        return { failure: error.message };
      }
      return { failure: `Failed to get secret ${key} at ${filePath}.` };
    }
  }

  public isSupportedFile(file: string) {
    const prefix = CONSTANTS.FILE_PATTERNS.ENV_FILE_PREFIX;
    const excluded: readonly string[] = CONSTANTS.FILE_PATTERNS.EXCLUDED_FILES;
    if (!file.startsWith(prefix) || excluded.includes(file)) {
      return false;
    }
    // Must be exactly ".env" or ".env.<something>" — reject ".envrc", ".environ", etc.
    return file.length === prefix.length || file[prefix.length] === '.';
  }
}

export const dotenvxCommand = new DotenvxCommand();
