import * as vscode from 'vscode';
import * as path from 'node:path';

import { preferences } from './preferences.js';
import { LogService } from './LogService.js';
import { dotenvxCommand } from './command.js';

export interface Patch {
  key: string;
  secret: string | undefined;
  encryptedSecret: string;
  start: { line: number; column: number };
  end: { line: number; column: number };
}

export function buildPatches(
  sourceCode: string,
  decryptedDotenv: Record<string, string | undefined>,
): Patch[] {
  const patches: Patch[] = [];
  const regex = /([a-zA-Z_][a-zA-Z_0-9]*)=(.+)/;
  let lineIndex = 0;

  const lines = sourceCode.split('\n');
  for (const line of lines) {
    lineIndex += 1;
    if (line.trimStart().startsWith('#')) {
      continue;
    }
    regex.lastIndex = 0;
    const matches = regex.exec(line);

    if (!matches) {
      continue;
    }
    const [, key, encryptedSecret] = matches;
    if (key.startsWith('DOTENV_PUBLIC_KEY')) {
      continue;
    }

    if (!encryptedSecret) {
      continue;
    }

    if (!(key in decryptedDotenv)) {
      continue;
    }
    const secret = decryptedDotenv[key];

    const startIndex = line.indexOf(encryptedSecret);
    const endIndex = startIndex + encryptedSecret.length;

    patches.push({
      key,
      secret,
      encryptedSecret,
      start: { line: lineIndex, column: startIndex },
      end: { line: lineIndex, column: endIndex },
    });
  }

  return patches;
}

class TextEditorDecorator implements vscode.Disposable {
  private maskDecoration = vscode.window.createTextEditorDecorationType({
    letterSpacing: '-1ch',
    opacity: '0',
  });

  private logger = new LogService();

  public dispose(): void {
    this.maskDecoration.dispose();
  }

  private apply(_ctx: vscode.ExtensionContext, editor: vscode.TextEditor, patches: Patch[]) {
    const decorations = patches.map((patch) => {
      const range = new vscode.Range(
        new vscode.Position(patch.start.line - 1, patch.start.column),
        new vscode.Position(patch.end.line - 1, patch.end.column),
      );

      return {
        range,
        hoverMessage: `Decrypted from ${patch.encryptedSecret}`,
        renderOptions: {
          after: {
            contentText: `"${patch.secret || ''}"`,
            // Can't get tm theme color, so use our own
            // https://github.com/microsoft/vscode/issues/32813
            color: '#328f8f',
          },
        },
      } satisfies vscode.DecorationOptions;
    });

    editor.setDecorations(this.maskDecoration, decorations);
  }

  public async redecorate(context: vscode.ExtensionContext, editor: vscode.TextEditor | undefined) {
    if (!editor) {
      return;
    }
    const filename = path.basename(editor.document.uri.fsPath);
    if (!dotenvxCommand.isSupportedFile(filename)) {
      return;
    }

    try {
      if (!preferences.autoRevealEnabled) {
        this.apply(context, editor, []);
      } else {
        const decryptedDotenv = await dotenvxCommand.getDecrypted(editor.document.fileName);
        if (!decryptedDotenv.success) {
          this.logger.error(decryptedDotenv.failure);
          vscode.window.showErrorMessage(decryptedDotenv.failure);
          return;
        }
        const sourceCode = editor.document.getText();
        const patches = buildPatches(sourceCode, decryptedDotenv.success);
        this.apply(context, editor, patches);
      }
    } catch (e) {
      this.logger.error('Failed to decorate dotenv', e);
    }
  }
}

export const decorator = new TextEditorDecorator();
