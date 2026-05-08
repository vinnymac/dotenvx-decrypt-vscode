import * as vscode from 'vscode';
import * as path from 'node:path';

import { DotenvVirtualDocumentProvider } from './virtualDocumentProvider.js';
import { findDotenvxBinaryPath } from './findDotenvxBinaryPath.js';
import { WorkspaceTrustManager } from './workspaceTrust.js';
import { autoRevealCommand } from './autoReveal.js';
import { dotenvxCommand } from './command.js';
import { CONSTANTS } from './constants.js';
import { DisposableManager } from './disposableManager.js';
import { Preferences, preferences } from './preferences.js';

const disposableManager = new DisposableManager();

let clipboardClearTimer: ReturnType<typeof setTimeout> | undefined;

async function copySecretToClipboard(secret: string, key: string) {
  await vscode.env.clipboard.writeText(secret);

  if (clipboardClearTimer) {
    clearTimeout(clipboardClearTimer);
  }

  const timeout = preferences.clipboardClearTimeoutSeconds;
  if (timeout > 0) {
    clipboardClearTimer = setTimeout(async () => {
      // Only clear if clipboard still contains the secret
      const current = await vscode.env.clipboard.readText();
      if (current === secret) {
        await vscode.env.clipboard.writeText('');
      }
      clipboardClearTimer = undefined;
    }, timeout * 1000);
    vscode.window.showInformationMessage(
      `Copied "${key}" to clipboard. Will auto-clear in ${timeout}s.`,
    );
  } else {
    vscode.window.showInformationMessage(`Copied "${key}" to clipboard.`);
  }
}

async function registerActivation(context: vscode.ExtensionContext) {
  const encryptCommand = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.ENCRYPT_DOTENV,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const fileName = path.basename(editor.document.fileName);
      const confirm = await vscode.window.showWarningMessage(
        `Encrypt all secrets in ${fileName}?`,
        { modal: true },
        'Encrypt',
      );
      if (confirm !== 'Encrypt') {
        return;
      }

      const encrypted = await dotenvxCommand.encrypt(editor.document.fileName);
      if (encrypted) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.FILE_ENCRYPTED);
      }
    },
  );
  disposableManager.register(encryptCommand);

  const checkVersionCommand = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.CHECK_VERSION,
    async () => {
      const version = await dotenvxCommand.checkVersion();
      if (version) {
        vscode.window.showInformationMessage(`dotenvx version: ${version}`);
      }
    },
  );
  disposableManager.register(checkVersionCommand);

  const provider = new DotenvVirtualDocumentProvider();
  const providerDisposable = vscode.workspace.registerTextDocumentContentProvider(
    DotenvVirtualDocumentProvider.scheme,
    provider,
  );
  disposableManager.register(providerDisposable);

  const showDecryptedCommand = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.SHOW_DECRYPTED,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const document = editor.document;
      if (document.uri.scheme !== 'file') {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.INCORRECT_SCHEME + document.uri.scheme);
        return;
      }

      const file = path.basename(document.fileName);
      if (!dotenvxCommand.isSupportedFile(file)) {
        vscode.window.showErrorMessage(
          `The open document (${file}) is not supported, try a .env file.`,
        );
        return;
      }

      const dotenvxPath = await findDotenvxBinaryPath();
      if (!dotenvxPath) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.DOTENVX_NOT_FOUND);
        return;
      }

      const uri = vscode.Uri.parse(`${CONSTANTS.DOTENVX_SCHEME}://${document.fileName}`);
      const doc = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(doc, { preview: false });
    },
  );
  disposableManager.register(showDecryptedCommand);

  const autoRevealCommands = await autoRevealCommand.register(context);
  disposableManager.register(autoRevealCommands);

  const copySecretForKeyCmd = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.COPY_SECRET,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const filePath = editor.document.fileName;
      const decrypted = await dotenvxCommand.getDecrypted(filePath);
      if (!decrypted.success) {
        vscode.window.showErrorMessage(decrypted.failure);
        return;
      }
      const key = await vscode.window.showQuickPick(Object.keys(decrypted.success), {
        title: 'Dotenvx: Copy Secret',
        placeHolder: 'Choose a secret key to copy',
        canPickMany: false,
      });

      if (!key) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NO_KEY_PROVIDED);
        return;
      }

      const dotenvSecret = await dotenvxCommand.getSecretForKey(key, filePath);
      if (dotenvSecret.success) {
        await copySecretToClipboard(dotenvSecret.success, key);
      } else if (dotenvSecret.failure) {
        vscode.window.showErrorMessage(dotenvSecret.failure);
      }
    },
  );
  disposableManager.register(copySecretForKeyCmd);

  const setSecretForKeyCmd = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.SET_SECRET,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const filePath = editor.document.fileName;

      const key = await vscode.window.showInputBox({
        title: 'Dotenvx: Enter Secret Key',
        prompt: 'Examples: DB_PASSWORD, RESEND_API_KEY, REDIS_CLUSTER_ENDPOINT',
        placeHolder: 'Enter a secret key',
        validateInput(value: string) {
          if (CONSTANTS.REGEX.ENV_KEY.test(value)) {
            return null;
          }
          return 'Your secret key must only include the characters: _ A-Z 0-9, and start with: _ A-Z';
        },
      });

      if (!key) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NO_KEY_PROVIDED);
        return;
      }

      const secret = await vscode.window.showInputBox({
        title: 'Dotenvx: Enter Secret',
        prompt: 'Be careful when sharing secrets, take your time, you are worth it!',
        placeHolder: `Enter your secret for "${key}"`,
        password: true,
      });

      if (!secret) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NO_SECRET_PROVIDED);
        return;
      }

      const result = await dotenvxCommand.setSecretForKey(key, secret, filePath);
      if (result) {
        vscode.window.showInformationMessage(`Secret "${key}" has been set.`);
      }
    },
  );
  disposableManager.register(setSecretForKeyCmd);

  const copySecretOnLineCmd = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.COPY_SECRET_LINE,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const filePath = editor.document.fileName;
      const lineText = editor.document.lineAt(editor.selection.active.line);
      const matches = CONSTANTS.REGEX.ENV_VAR.exec(lineText.text.trim());
      if (!matches) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NOTHING_TO_COPY);
        return;
      }

      const [, key] = matches;
      const dotenvSecret = await dotenvxCommand.getSecretForKey(key, filePath);
      if (dotenvSecret.success) {
        await copySecretToClipboard(dotenvSecret.success, key);
      } else if (dotenvSecret.failure) {
        vscode.window.showErrorMessage(dotenvSecret.failure);
      }
    },
  );
  disposableManager.register(copySecretOnLineCmd);

  const decryptSecretOnLineCmd = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.DECRYPT_SECRET_LINE,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const filePath = editor.document.fileName;
      const fileName = path.basename(filePath);
      const lineText = editor.document.lineAt(editor.selection.active.line);
      const matches = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec(lineText.text.trim());
      if (!matches) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NOTHING_TO_DECRYPT);
        return;
      }

      const [, key, value] = matches;
      if (!key) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NO_KEY_PROVIDED);
        return;
      } else if (CONSTANTS.REGEX.PUBLIC_KEY.test(key)) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.PUBLIC_KEY_NO_DECRYPT);
        return;
      } else if (value && !CONSTANTS.REGEX.ENCRYPTED_VALUE.test(value)) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.SECRET_NOT_ENCRYPTED);
        return;
      }
      const dotenvSecret = await dotenvxCommand.getSecretForKey(key, filePath);
      if (dotenvSecret.success) {
        await dotenvxCommand.setSecretForKey(key, dotenvSecret.success, filePath, false);
        vscode.window.showInformationMessage(
          `The secret "${key}" has been decrypted in ${fileName}.`,
        );
      } else if (dotenvSecret.failure) {
        vscode.window.showErrorMessage(dotenvSecret.failure);
      }
    },
  );
  disposableManager.register(decryptSecretOnLineCmd);

  const encryptSecretOnLineCmd = vscode.commands.registerCommand(
    CONSTANTS.COMMANDS.ENCRYPT_SECRET_LINE,
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage(CONSTANTS.MESSAGES.NO_ACTIVE_EDITOR);
        return;
      }

      const filePath = editor.document.fileName;
      const fileName = path.basename(filePath);
      const lineText = editor.document.lineAt(editor.selection.active.line);
      const matches = CONSTANTS.REGEX.ENV_VAR_WITH_VALUE.exec(lineText.text.trim());
      if (!matches) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NOTHING_TO_ENCRYPT);
        return;
      }

      const [, key, value] = matches;
      if (!key) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.NO_KEY_PROVIDED);
        return;
      } else if (CONSTANTS.REGEX.PUBLIC_KEY.test(key)) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.PUBLIC_KEY_NO_ENCRYPT);
        return;
      } else if (value && CONSTANTS.REGEX.ENCRYPTED_VALUE.test(value)) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.SECRET_ALREADY_ENCRYPTED);
        return;
      }

      const confirm = await vscode.window.showWarningMessage(
        `Encrypt "${key}" in ${fileName}?`,
        { modal: true },
        'Encrypt',
      );
      if (confirm !== 'Encrypt') {
        return;
      }

      const result = await dotenvxCommand.encrypt(filePath, key);
      if (result) {
        vscode.window.showInformationMessage(
          `The secret "${key}" has been encrypted in ${fileName}.`,
        );
      }
    },
  );
  disposableManager.register(encryptSecretOnLineCmd);

  // Invalidate binary cache when workspace folders change
  const workspaceFolderWatcher = vscode.workspace.onDidChangeWorkspaceFolders(() => {
    dotenvxCommand.invalidateBinaryCache();
  });
  disposableManager.register(workspaceFolderWatcher);

  // Status bar item showing reveal state for .env files
  const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = CONSTANTS.COMMANDS.TOGGLE_VISIBILITY;

  function updateStatusBar(editor: vscode.TextEditor | undefined) {
    if (!editor || !dotenvxCommand.isSupportedFile(path.basename(editor.document.fileName))) {
      statusBarItem.hide();
      return;
    }
    if (preferences.autoRevealEnabled) {
      statusBarItem.text = '$(eye) Secrets Revealed';
      statusBarItem.tooltip = 'Click to hide decrypted secrets';
    } else {
      statusBarItem.text = '$(eye-closed) Secrets Hidden';
      statusBarItem.tooltip = 'Click to reveal decrypted secrets';
    }
    statusBarItem.show();
  }

  updateStatusBar(vscode.window.activeTextEditor);
  const statusBarEditorWatcher = vscode.window.onDidChangeActiveTextEditor(updateStatusBar);
  const statusBarConfigWatcher = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration(Preferences.keys.enableAutoReveal)) {
      updateStatusBar(vscode.window.activeTextEditor);
    }
  });
  disposableManager.register([statusBarItem, statusBarEditorWatcher, statusBarConfigWatcher]);

  // Register all disposables with the extension context
  context.subscriptions.push(...disposableManager.all);

  setTimeout(async () => {
    try {
      const supported = await dotenvxCommand.checkVersionSupported();
      if (!supported) {
        vscode.window.showErrorMessage(CONSTANTS.MESSAGES.UNSUPPORTED_VERSION);
      }
    } catch {
      // Version check is best-effort; don't crash the extension host
    }
  }, CONSTANTS.TIMEOUTS.VERSION_CHECK_DELAY);
}

export async function activate(context: vscode.ExtensionContext) {
  if (!WorkspaceTrustManager.isWorkspaceTrusted()) {
    // Defer activation until workspace is trusted
    const trustListener = WorkspaceTrustManager.onDidGrantWorkspaceTrust(() => {
      registerActivation(context);
      trustListener.dispose();
    });
    context.subscriptions.push(trustListener);
    return;
  }

  registerActivation(context);
}

export function deactivate() {
  disposableManager.dispose();
}
