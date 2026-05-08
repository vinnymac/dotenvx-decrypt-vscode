import { describe, it, expect, vi } from 'vitest';
import { DisposableManager } from '../src/disposableManager.js';

describe('DisposableManager', () => {
  it('registers and disposes a single disposable', () => {
    const manager = new DisposableManager();
    const dispose = vi.fn();
    manager.register({ dispose });

    expect(manager.all).toHaveLength(1);
    manager.dispose();
    expect(dispose).toHaveBeenCalledOnce();
    expect(manager.all).toHaveLength(0);
  });

  it('registers an array of disposables', () => {
    const manager = new DisposableManager();
    const d1 = { dispose: vi.fn() };
    const d2 = { dispose: vi.fn() };
    manager.register([d1, d2]);

    expect(manager.all).toHaveLength(2);
    manager.dispose();
    expect(d1.dispose).toHaveBeenCalledOnce();
    expect(d2.dispose).toHaveBeenCalledOnce();
  });

  it('catches errors during dispose without breaking other disposables', () => {
    const manager = new DisposableManager();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const d1 = {
      dispose: vi.fn(() => {
        throw new Error('boom');
      }),
    };
    const d2 = { dispose: vi.fn() };
    manager.register([d1, d2]);

    manager.dispose();

    // Both are attempted (pop order is reverse)
    expect(d2.dispose).toHaveBeenCalledOnce();
    expect(d1.dispose).toHaveBeenCalledOnce();
    expect(errorSpy).toHaveBeenCalledWith('Error disposing resource:', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('is safe to call dispose with no registered disposables', () => {
    const manager = new DisposableManager();
    expect(() => manager.dispose()).not.toThrow();
  });

  it('is safe to call dispose multiple times', () => {
    const manager = new DisposableManager();
    const dispose = vi.fn();
    manager.register({ dispose });

    manager.dispose();
    manager.dispose();

    expect(dispose).toHaveBeenCalledOnce();
  });

  it('exposes all registered disposables via all getter', () => {
    const manager = new DisposableManager();
    const d1 = { dispose: vi.fn() };
    const d2 = { dispose: vi.fn() };
    manager.register(d1);
    manager.register(d2);

    const all = manager.all;
    expect(all).toHaveLength(2);
    expect(all[0]).toBe(d1);
    expect(all[1]).toBe(d2);
  });
});
