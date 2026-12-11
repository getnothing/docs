import { createElement, type ComponentType, type ReactNode } from 'react';

type Args = Record<string, unknown>;
interface StoryContext {
  name: string;
  args: Args;
  parameters: Record<string, unknown>;
  globals: Record<string, unknown>;
}
type Render = (args: Args, context: StoryContext) => ReactNode;
type Decorator = (Story: () => ReactNode, context: StoryContext) => ReactNode;

interface Annotations {
  component?: ComponentType<Args>;
  args?: Args;
  parameters?: Record<string, unknown>;
  render?: Render;
  decorators?: Decorator[];
}

function annotations(value: unknown): Annotations | null {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- CSF 2 stories are plain render functions
  if (typeof value === 'function') return { render: value as Render };
  if (typeof value !== 'object' || value === null) return null;
  return value;
}

export interface StoryPreviewProps {
  /** A `*.stories.tsx` module namespace (`import * as stories`). */
  stories: Record<string, unknown>;
  /** The story's export name, e.g. `'Default'`. */
  name: string;
}

/**
 * Renders one Storybook story (CSF 3) outside Storybook: meta and story `args` merged, the story's `render`, the meta's
 * `render` or the meta's `component`, wrapped in story then meta `decorators`. `play` functions never run.
 */
export function StoryPreview({ stories, name }: StoryPreviewProps) {
  if (name === 'default') return null;
  const meta = annotations(stories.default) ?? {};
  const story = annotations(stories[name]);
  if (!story) return null;

  const args: Args = { ...meta.args, ...story.args };
  const context: StoryContext = { name, args, parameters: { ...meta.parameters, ...story.parameters }, globals: {} };
  const base = (): ReactNode => {
    if (story.render) return story.render(args, context);
    if (meta.render) return meta.render(args, context);
    return meta.component ? createElement(meta.component, args) : null;
  };
  const decorators = [...(story.decorators ?? []), ...(meta.decorators ?? [])];
  const run = decorators.reduce<() => ReactNode>((inner, decorator) => () => decorator(inner, context), base);
  return <>{run()}</>;
}
