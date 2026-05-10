import * as vscode from 'vscode';
import * as fs from 'node:fs';
import * as rl from 'node:readline';

import { findDotenvxBinaryPath } from './findDotenvxBinaryPath.js';
import { dotenvxCommand } from './command.js';

export class DotenvVirtualDocumentProvider implements vscode.TextDocumentContentProvider {
  static scheme = 'dotenvx';

  private async processLineByLine(filePath: string, result: Record<string, string | undefined>) {
    const fileStream = fs.createReadStream(filePath);
    const readline = rl.createInterface({
      input: fileStream,
      crlfDelay: Infinity,
    });

    try {
      let decryptedFileContent = '#/ The secrets in this file have been decrypted by dotenvx\n\n';

      for await (const line of readline) {
        if (line.trimStart().startsWith('#')) {
          decryptedFileContent += `${line}\n`;
          continue;
        }
        const matches = line.match(/([a-zA-Z_][a-zA-Z_0-9]*)=/);
        if (matches) {
          const [, key] = matches;
          const decryptedValue = result[key];
          if (decryptedValue || decryptedValue === '') {
            decryptedFileContent += `${key}="${decryptedValue}"\n`;
            continue;
          }
        }
        decryptedFileContent += `${line}\n`;
      }
      return decryptedFileContent;
    } finally {
      readline.close();
    }
  }

  private async asyncProvideTextDocumentContent(uri: vscode.Uri): Promise<string> {
    const dotenvxPath = await findDotenvxBinaryPath();
    if (!dotenvxPath) {
      const msg =
        'dotenvx binary not found. Please install dotenvx globally or in your project, then try again.';
      vscode.window.showErrorMessage(msg);
      return `# Decryption Failed\n\n${msg}\n`;
    }

    const filePath = uri.path;
    const decryptedDotenv = await dotenvxCommand.getDecrypted(filePath);
    if (!decryptedDotenv.success) {
      vscode.window.showErrorMessage(decryptedDotenv.failure);
      return (
        `# Decryption Failed\n\n${decryptedDotenv.failure}\n\n` +
        `# Debugging Steps:\n` +
        `# - Ensure .env.keys is present with the correct private key\n` +
        `# - Verify dotenvx is installed: dotenvx --version\n` +
        `# - Try decrypting manually: dotenvx get -f ${filePath}\n`
      );
    }
    const decryptedContent = await this.processLineByLine(filePath, decryptedDotenv.success);
    return decryptedContent;
  }

  provideTextDocumentContent(uri: vscode.Uri): vscode.ProviderResult<string> {
    return this.asyncProvideTextDocumentContent(uri);
  }
}
