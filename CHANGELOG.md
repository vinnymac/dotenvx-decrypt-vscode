# Change Log

All notable changes to the "dotenvx" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

### Added

- Status bar item showing whether secrets are currently revealed
- Clipboard auto-clear after copying secrets to prevent accidental exposure
- Confirmation dialogs before encrypt operations
- Workspace trust gating — extension activation is blocked in untrusted workspaces
- Debounced auto-reveal and dynamic CodeLens updates
- Vitest test infrastructure with vscode mock
- Pure logic, core business logic, and infrastructure module tests

### Changed

- Migrated to pnpm 11 and Node.js 24 LTS
- Migrated to ESLint 9 flat config with typescript-eslint v8
- Upgraded TypeScript to v5.9, esbuild to v0.25, lint-staged to v16
- Upgraded safe dependencies and replaced npm-run-all with npm-run-all2
- Refactored source into utility modules and tightened the build
- Made LogService log level static across all instances
- Lazy-initialized output channel and removed unused progressManager

### Fixed

- Regex anchoring, comment-line parsing, and extracted shared constants
- Disposal hygiene for commands and event listeners
- Auto-reveal semantics to correctly track revealed state
- Command execution reliability
- Error handling, race conditions, and resource leaks

## [0.1.0] - 2025-07-28

### Changed

- Replaced find-up with empathic
- Optimized extension imagery
- Use execFile instead of exec for faster binary calls

### Removed

- Removed dependency on dotenvx
- Removed marketing imagery from extension
