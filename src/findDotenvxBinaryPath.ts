import * as vscode from 'vscode';
import * as find from 'empathic/find';
import * as cp from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as util from 'node:util';

const execAsync = util.promisify(cp.exec);

export async function findDotenvxBinaryPath(): Promise<string | null> {
  try {
    // Lookup globally installed binary
    const lookupCommand = process.platform === 'win32' ? 'where dotenvx' : 'which dotenvx';
    const { stdout, stderr } = await execAsync(lookupCommand);
    if (stderr) {
      throw new Error(stderr);
    }
    const globalPath = stdout.toString().trim();
    if (globalPath) {
      return globalPath;
    }
  } catch {
    // Global binary not found, fall through to local checks
  }

  // Check local node_modules
  if (!vscode.workspace.workspaceFolders && vscode.workspace.rootPath) {
    const localPath = path.join(vscode.workspace.rootPath, 'node_modules', '.bin', 'dotenvx');
    if (fs.existsSync(localPath)) {
      return localPath;
    }
  }

  if (vscode.workspace.workspaceFolders) {
    for (const folder of Array.from(vscode.workspace.workspaceFolders)) {
      const localPath = path.join(folder.uri.fsPath, 'node_modules', '.bin', 'dotenvx');
      if (fs.existsSync(localPath)) {
        return localPath;
      }
    }
  }

  const found = find.up('node_modules/.bin/dotenvx');
  if (found) {
    return found;
  }

  return null;
}

export async function findDotenvxModulePath(): Promise<string | null> {
  const dotenvxModule = path.join('node_modules', '@dotenvx', 'dotenvx', 'src', 'lib', 'main.js');
  // Check local node_modules
  if (!vscode.workspace.workspaceFolders && vscode.workspace.rootPath) {
    const localPath = path.join(vscode.workspace.rootPath, dotenvxModule);
    if (fs.existsSync(localPath)) {
      return localPath;
    }
  }

  if (vscode.workspace.workspaceFolders) {
    for (const folder of Array.from(vscode.workspace.workspaceFolders)) {
      const localPath = path.join(folder.uri.fsPath, dotenvxModule);
      if (fs.existsSync(localPath)) {
        return localPath;
      }
    }
  }

  const found = find.up(dotenvxModule);
  if (found) {
    return found;
  }

  return null;
}
