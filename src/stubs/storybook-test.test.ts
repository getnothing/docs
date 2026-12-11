// @vitest-environment jsdom
import { expect as storyExpect, fn, userEvent, waitFor, within } from './storybook-test.ts';

describe('storybook/test stub', () => {
  test('fn returns a callable no-op that records calls', () => {
    const spy = fn();
    expect(spy(1, 2)).toBeUndefined();
    expect(spy.mock.calls).toEqual([[1, 2]]);
  });

  test('fn wraps an implementation', () => {
    expect(fn((a: number) => a * 2)(3)).toBe(6);
  });

  test('within() can run at module load; only its queries throw', () => {
    expect(() => within({})).not.toThrow();
  });

  test('play-only helpers throw', () => {
    for (const helper of [
      () => storyExpect(1),
      () => within({}).getByRole?.('button'),
      () => waitFor(() => {}),
      () => userEvent.click?.(),
    ]) {
      expect(helper).toThrow(/play functions do not run in docs/);
    }
  });
});
