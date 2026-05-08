import * as vscode from 'vscode';

export class DisposableManager {
  private disposables: vscode.Disposable[] = [];

  public register(disposable: vscode.Disposable | vscode.Disposable[]): void {
    if (Array.isArray(disposable)) {
      this.disposables.push(...disposable);
    } else {
      this.disposables.push(disposable);
    }
  }

  public dispose(): void {
    while (this.disposables.length) {
      const disposable = this.disposables.pop();
      if (disposable) {
        try {
          disposable.dispose();
        } catch (error) {
          console.error('Error disposing resource:', error);
        }
      }
    }
  }

  public get all(): ReadonlyArray<vscode.Disposable> {
    return this.disposables;
  }
}
