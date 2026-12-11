// Replaces `storybook/test` when a docs site renders Storybook stories: args may call `fn()` at module load, but play
// functions never run, so everything they use throws if reached.

const PLAY_ONLY = 'play functions do not run in docs';

/** A spy: records its calls and runs `implementation` when given. */
export function fn<A extends unknown[], R>(
  implementation?: (...args: A) => R,
): ((...args: A) => R | undefined) & { mock: { calls: A[] } } {
  const calls: A[] = [];
  const mock = (...args: A) => {
    calls.push(args);
    return implementation?.(...args);
  };
  return Object.assign(mock, { mock: { calls } });
}

function playOnly(..._args: unknown[]): never {
  throw new Error(PLAY_ONLY);
}

export const expect = playOnly;
export const within = playOnly;
export const waitFor = playOnly;
export const userEvent: Record<string, (...args: unknown[]) => never> = new Proxy({}, { get: () => playOnly });
export const spyOn = playOnly;
