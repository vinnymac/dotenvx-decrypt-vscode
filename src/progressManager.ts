import * as vscode from 'vscode';

export class ProgressManager {
  public static async withProgress<T>(
    title: string,
    task: (
      progress: vscode.Progress<{ message?: string; increment?: number }>,
      token: vscode.CancellationToken,
    ) => Thenable<T>,
    cancellable = false,
  ): Promise<T> {
    return vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title,
        cancellable,
      },
      task,
    );
  }

  public static async withStatusBarProgress<T>(
    task: (token: vscode.CancellationToken) => Thenable<T>,
  ): Promise<T> {
    return vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Window,
        title: 'Processing...',
      },
      (_progress, token) => task(token),
    );
  }

  public static showProgress(message: string): vscode.Disposable {
    return vscode.window.setStatusBarMessage(`$(sync~spin) ${message}`);
  }
}
