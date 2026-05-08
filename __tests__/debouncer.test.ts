import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Debouncer } from '../src/debouncer.js';

describe('Debouncer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls the function after the delay', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced();
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('does not call the function before the delay', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced();
    vi.advanceTimersByTime(50);
    expect(fn).not.toHaveBeenCalled();
  });

  it('resets the timer on rapid successive calls', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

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
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced('hello', 42);
    vi.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledWith('hello', 42);
  });

  it('only fires with the last arguments on rapid calls', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced('first');
    debounced('second');
    debounced('third');

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith('third');
  });

  it('cancel() prevents pending execution', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced();
    debouncer.cancel();

    vi.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });

  it('dispose() cancels pending execution', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced();
    debouncer.dispose();

    vi.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });

  it('allows new calls after a previous one fires', () => {
    const debouncer = new Debouncer();
    const fn = vi.fn();
    const debounced = debouncer.debounce(fn, 100);

    debounced('first');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);

    debounced('second');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('second');
  });

  it('cancel is safe to call with no pending timeout', () => {
    const debouncer = new Debouncer();
    expect(() => debouncer.cancel()).not.toThrow();
  });
});
