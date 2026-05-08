import { vi } from 'vitest';

export class Position {
  constructor(
    public readonly line: number,
    public readonly character: number,
  ) {}
}

export class Range {
  public readonly start: Position;
  public readonly end: Position;

  constructor(startLine: number, startChar: number, endLine: number, endChar: number);
  constructor(start: Position, end: Position);
  constructor(
    startOrStartLine: Position | number,
    endOrStartChar: Position | number,
    endLine?: number,
    endChar?: number,
  ) {
    if (typeof startOrStartLine === 'number') {
      this.start = new Position(startOrStartLine, endOrStartChar as number);
      this.end = new Position(endLine!, endChar!);
    } else {
      this.start = startOrStartLine;
      this.end = endOrStartChar as Position;
    }
  }
}

export class Uri {
  static parse(value: string) {
    return new Uri('file', '', value, '', '');
  }
  static file(path: string) {
    return new Uri('file', '', path, '', '');
  }
  constructor(
    public readonly scheme: string,
    public readonly authority: string,
    public readonly path: string,
    public readonly query: string,
    public readonly fragment: string,
  ) {}
  get fsPath() {
    return this.path;
  }
  toString() {
    return `${this.scheme}://${this.path}`;
  }
}

export class Disposable {
  constructor(private callOnDispose: () => void) {}
  dispose() {
    this.callOnDispose();
  }
  static from(...disposables: { dispose: () => void }[]) {
    return new Disposable(() => disposables.forEach((d) => d.dispose()));
  }
}

export class EventEmitter<T> {
  private listeners: ((e: T) => void)[] = [];
  event = (listener: (e: T) => void) => {
    this.listeners.push(listener);
    return new Disposable(() => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    });
  };
  fire(data: T) {
    this.listeners.forEach((l) => l(data));
  }
  dispose() {
    this.listeners = [];
  }
}

export class CodeLens {
  constructor(
    public range: Range,
    public command?: { title: string; command: string; tooltip?: string },
  ) {}
}

export enum ConfigurationTarget {
  Global = 1,
  Workspace = 2,
  WorkspaceFolder = 3,
}

export enum ProgressLocation {
  Notification = 15,
  Window = 10,
}

export const window = {
  createOutputChannel: vi.fn(() => ({
    appendLine: vi.fn(),
    show: vi.fn(),
    dispose: vi.fn(),
  })),
  createTextEditorDecorationType: vi.fn(() => ({ dispose: vi.fn() })),
  showErrorMessage: vi.fn(async () => undefined),
  showWarningMessage: vi.fn(async () => undefined),
  showInformationMessage: vi.fn(async () => undefined),
  showQuickPick: vi.fn(async () => undefined),
  showInputBox: vi.fn(async () => undefined),
  showTextDocument: vi.fn(async () => undefined),
  onDidChangeActiveTextEditor: vi.fn(() => new Disposable(() => {})),
  visibleTextEditors: [] as unknown[],
  activeTextEditor: undefined as unknown,
  withProgress: vi.fn(
    async (_opts: unknown, task: (progress: { report: () => void }) => Promise<unknown>) =>
      task({ report: vi.fn() }),
  ),
  setStatusBarMessage: vi.fn(() => new Disposable(() => {})),
};

export const workspace = {
  getConfiguration: vi.fn(() => ({
    get: vi.fn(),
    update: vi.fn(async () => {}),
  })),
  workspaceFolders: undefined as unknown,
  rootPath: undefined as string | undefined,
  isTrusted: true,
  registerTextDocumentContentProvider: vi.fn(() => new Disposable(() => {})),
  openTextDocument: vi.fn(async () => ({})),
  onDidOpenTextDocument: vi.fn(() => new Disposable(() => {})),
  onDidChangeConfiguration: vi.fn(() => new Disposable(() => {})),
  onDidGrantWorkspaceTrust: vi.fn(() => new Disposable(() => {})),
  onDidChangeWorkspaceFolders: vi.fn(() => new Disposable(() => {})),
};

export const commands = {
  registerCommand: vi.fn(() => new Disposable(() => {})),
  executeCommand: vi.fn(async () => {}),
};

export const languages = {
  registerCodeLensProvider: vi.fn(() => new Disposable(() => {})),
};

export const env = {
  clipboard: {
    writeText: vi.fn(async () => {}),
    readText: vi.fn(async () => ''),
  },
};
