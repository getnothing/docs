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

const queries: Record<string, (...args: unknown[]) => never> = new Proxy({}, { get: () => playOnly });

export const expect = playOnly;
/** Stories often bind `within(document.body)` at module load; only the queries, used by play functions, throw. */
export const within = (..._args: unknown[]) => queries;
export const waitFor = playOnly;
export const userEvent = queries;
export const spyOn = playOnly;
