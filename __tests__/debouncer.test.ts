import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Debouncer } from '../src/debouncer.js';

describe('Debouncer', () => {
  let debouncer: Debouncer;
  let fn: ReturnType<typeof vi.fn>;
  let debounced: (...args: unknown[]) => void;

  beforeEach(() => {
    vi.useFakeTimers();
    debouncer = new Debouncer();
    fn = vi.fn();
    debounced = debouncer.debounce(fn, 100);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls the function after the delay', () => {
    debounced();
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('does not call the function before the delay', () => {
    debounced();
    vi.advanceTimersByTime(50);
    expect(fn).not.toHaveBeenCalled();
  });

  it('resets the timer on rapid successive calls', () => {
    debounced();
    vi.advanceTimersByTime(50);
    debounced();
    vi.advanceTimersByTime(50);
    debounced();
    vi.advanceTimersByTime(50);

    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(50);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('passes arguments through to the debounced function', () => {
    debounced('hello', 42);
    vi.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledWith('hello', 42);
  });

  it('only fires with the last arguments on rapid calls', () => {
    debounced('first');
    debounced('second');
    debounced('third');

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith('third');
  });

  it('cancel() prevents pending execution', () => {
    debounced();
    debouncer.cancel();

    vi.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });

  it('dispose() cancels pending execution', () => {
    debounced();
    debouncer.dispose();

    vi.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });

  it('allows new calls after a previous one fires', () => {
    debounced('first');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);

    debounced('second');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('second');
  });

  it('cancel is safe to call with no pending timeout', () => {
    const fresh = new Debouncer();
    expect(() => fresh.cancel()).not.toThrow();
  });
});
