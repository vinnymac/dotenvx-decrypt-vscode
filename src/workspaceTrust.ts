import * as vscode from 'vscode';
import { ErrorHandler } from './errorHandler.js';

export class WorkspaceTrustManager {
  public static async checkWorkspaceTrust(): Promise<boolean> {
    try {
      // Check if workspace trust is supported (VSCode 1.57+)
      if (!vscode.workspace.isTrusted) {
        const result = await vscode.window.showWarningMessage(
          'This extension requires workspace trust to decrypt .env files. Would you like to trust this workspace?',
          'Trust Workspace',
          'Cancel',
        );

        if (result === 'Trust Workspace') {
          // Request trust - this will show the VSCode trust dialog
          await vscode.commands.executeCommand('workbench.action.manageworkspaceTrust');
          return false; // User needs to manually trust, extension will reactivate
        }

        return false;
      }

      return true;
    } catch (error) {
      // Workspace trust API might not be available in older versions
      ErrorHandler.handle(error, 'Workspace trust check');
      return true; // Assume trusted for older VSCode versions
    }
  }

  public static isWorkspaceTrusted(): boolean {
    try {
      return vscode.workspace.isTrusted ?? true;
    } catch {
      // Fallback for older VSCode versions
      return true;
    }
  }

  public static onDidGrantWorkspaceTrust(callback: () => void): vscode.Disposable {
    try {
      return vscode.workspace.onDidGrantWorkspaceTrust(callback);
    } catch {
      // Return a no-op disposable for older VSCode versions
      return {
        dispose: () => {},
      };
    }
  }

  public static async requireTrustForOperation<T>(
    operation: () => Promise<T>,
    errorMessage: string = 'This operation requires workspace trust.',
  ): Promise<T | null> {
    if (!this.isWorkspaceTrusted()) {
      const trusted = await this.checkWorkspaceTrust();
      if (!trusted) {
        ErrorHandler.showUserError(errorMessage);
        return null;
      }
    }

    return await operation();
  }
}
