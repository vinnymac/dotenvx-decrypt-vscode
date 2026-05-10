import * as vscode from 'vscode';

import { preferences } from './preferences.js';
import { CONSTANTS } from './constants.js';

export class CodeLensProvider implements vscode.CodeLensProvider, vscode.Disposable {
  private topOfFileRange = new vscode.Range(0, 1, 10, 10);
  private _onDidChangeCodeLenses: vscode.EventEmitter<void> = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses: vscode.Event<void> = this._onDidChangeCodeLenses.event;
  private configDisposable: vscode.Disposable;

  constructor() {
    this.configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('dotenvx')) {
        this._onDidChangeCodeLenses.fire();
      }
    });
  }

  dispose() {
    this.configDisposable.dispose();
    this._onDidChangeCodeLenses.dispose();
  }

  public provideCodeLenses(
    _document: vscode.TextDocument,
    _token: vscode.CancellationToken,
  ): vscode.CodeLens[] {
    if (!preferences.displayAutoRevealCodeLensEnabled) {
      return [];
    }
    return [new vscode.CodeLens(this.topOfFileRange, this.getCodeLensCommand())];
  }

  public resolveCodeLens(codeLens: vscode.CodeLens, _token: vscode.CancellationToken) {
    codeLens.command = this.getCodeLensCommand();
    return codeLens;
  }

  private getCodeLensCommand() {
    const title = preferences.autoRevealEnabled ? 'Hide Secrets' : 'Reveal Secrets';
    return {
      title,
      tooltip: title,
      command: CONSTANTS.COMMANDS.TOGGLE_VISIBILITY,
    };
  }
}
