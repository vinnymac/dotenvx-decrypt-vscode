import * as vscode from 'vscode';

import { decorator } from './textEditorDecorator.js';
import { Preferences, preferences } from './preferences.js';
import { LogService } from './LogService.js';
import { CodeLensProvider } from './codeLens.js';
import { Debouncer } from './debouncer.js';
import { CONSTANTS } from './constants.js';

class AutoReveal {
  private logger = new LogService();
  private debouncer = new Debouncer();

  configureListeners(context: vscode.ExtensionContext): vscode.Disposable[] {
    const debouncedRedecorate = this.debouncer.debounce((editor?: vscode.TextEditor) => {
      decorator.redecorate(context, editor);
    }, CONSTANTS.TIMEOUTS.DEBOUNCE_DELAY);

    const d1 = vscode.window.onDidChangeActiveTextEditor((editor) => {
      debouncedRedecorate(editor);
    });
    const d2 = vscode.workspace.onDidOpenTextDocument((event) => {
      const [openEditor] = vscode.window.visibleTextEditors.filter((editor) => {
        try {
          return editor.document.uri === event.uri;
        } catch (error) {
          this.logger.error('Failed to compare editor document uris', error);
          return false;
        }
      });
      debouncedRedecorate(openEditor);
    });

    const d3 = vscode.workspace.onDidChangeConfiguration(async (event) => {
      if (event.affectsConfiguration(Preferences.keys.enableAutoReveal)) {
        await decorator.redecorate(context, vscode.window.activeTextEditor);
      }
    });

    return [d1, d2, d3];
  }

  async register(context: vscode.ExtensionContext) {
    decorator.redecorate(context, vscode.window.activeTextEditor);

    const listenerDisposables = this.configureListeners(context);

    const commandSubs: vscode.Disposable[] = [...listenerDisposables];

    const codelensProvider = new CodeLensProvider();
    const codeLens = vscode.languages.registerCodeLensProvider(
      { scheme: 'file', pattern: '**/.env*' },
      codelensProvider,
    );
    commandSubs.push(codeLens, codelensProvider);

    const toggleSecretVisibilityCmd = vscode.commands.registerCommand(
      CONSTANTS.COMMANDS.TOGGLE_VISIBILITY,
      async () => {
        await preferences.autoRevealToggle(!preferences.autoRevealEnabled);
      },
    );
    commandSubs.push(toggleSecretVisibilityCmd);

    const toggleSecretVisibilityTouchbarCmd = vscode.commands.registerCommand(
      CONSTANTS.COMMANDS.TOGGLE_TOUCHBAR,
      async () => {
        await preferences.autoRevealToggle(!preferences.autoRevealEnabled);
      },
    );
    commandSubs.push(toggleSecretVisibilityTouchbarCmd);

    const disableSecretVisibilityCmd = vscode.commands.registerCommand(
      CONSTANTS.COMMANDS.HIDE_SECRETS,
      async () => {
        await preferences.autoRevealToggle(false);
      },
    );
    commandSubs.push(disableSecretVisibilityCmd);

    const enableSecretVisibilityCmd = vscode.commands.registerCommand(
      CONSTANTS.COMMANDS.SHOW_SECRETS,
      async () => {
        await preferences.autoRevealToggle(true);
      },
    );
    commandSubs.push(enableSecretVisibilityCmd);

    commandSubs.push(decorator);

    return commandSubs;
  }
}

export const autoRevealCommand = new AutoReveal();
