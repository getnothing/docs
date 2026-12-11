// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';

import { Callout } from './callout.tsx';
import { CodeBlock } from './code-block.tsx';
import { CodeGroup } from './code-group.tsx';
import { Kbd } from './kbd.tsx';
import { PackageManagerTabs } from './package-manager-tabs.tsx';
import { PropsTable } from './props-table.tsx';
import { Steps } from './steps.tsx';
import { StoryPreview } from './story-preview.tsx';
import { TableScroll } from './table-scroll.tsx';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Callout', () => {
  test.each([
    ['note', 'Note'],
    ['tip', 'Tip'],
    ['important', 'Important'],
    ['warning', 'Warning'],
    ['caution', 'Caution'],
  ] as const)('%s is a note named %s', (type, label) => {
    render(<Callout type={type}>Body</Callout>);
    const note = screen.getByRole('note', { name: label });
    expect(note).toHaveAttribute('data-type', type);
    expect(note).toHaveTextContent('Body');
  });

  test('uses the title as its name', () => {
    render(<Callout title="Before you start">Body</Callout>);
    expect(screen.getByRole('note', { name: 'Before you start' })).toBeInTheDocument();
  });
});

describe('PackageManagerTabs', () => {
  test('shows the command for every package manager', () => {
    render(<PackageManagerTabs command="add" args="@getnothing/ui" />);
    expect(screen.getByRole('tab', { name: 'pnpm' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('pnpm add @getnothing/ui')).toBeInTheDocument();
  });

  test.each([
    ['add', false, ['pnpm add x', 'npm install x', 'yarn add x', 'bun add x']],
    ['add', true, ['pnpm add -D x', 'npm install -D x', 'yarn add -D x', 'bun add -D x']],
    ['exec', false, ['pnpm exec x', 'npx x', 'yarn x', 'bunx x']],
    ['create', false, ['pnpm create x', 'npm create x', 'yarn create x', 'bun create x']],
    ['install', false, ['pnpm install', 'npm install', 'yarn install', 'bun install']],
  ] as const)('%s (dev: %s)', async (command, dev, expected) => {
    const user = userEvent.setup();
    render(<PackageManagerTabs command={command} args={command === 'install' ? '' : 'x'} dev={dev} />);
    for (const [index, manager] of ['pnpm', 'npm', 'yarn', 'bun'].entries()) {
      await user.click(screen.getByRole('tab', { name: manager }));
      expect(screen.getByRole('tabpanel')).toHaveTextContent(expected[index] ?? '');
    }
  });

  test('switches every instance and remembers the choice', async () => {
    const user = userEvent.setup();
    render(
      <>
        <PackageManagerTabs command="add" args="a" />
        <PackageManagerTabs command="add" args="b" />
      </>,
    );
    await user.click(screen.getAllByRole('tab', { name: 'npm' })[0]!);
    for (const tab of screen.getAllByRole('tab', { name: 'npm' })) expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(localStorage.getItem('nd-pm')).toBe('npm');
  });

  test('still switches when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const user = userEvent.setup();
    render(<PackageManagerTabs command="add" args="a" />);
    await user.click(screen.getByRole('tab', { name: 'yarn' }));
    expect(screen.getByRole('tab', { name: 'yarn' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('CodeBlock', () => {
  test('copies the code without the button label', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(
      <CodeBlock>
        <code>pnpm add x</code>
      </CodeBlock>,
    );
    const button = await screen.findByRole('button', { name: 'Copy code' });
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith('pnpm add x');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  test('goes back to "Copy code" after two seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    render(
      <CodeBlock>
        <code>x</code>
      </CodeBlock>,
    );
    await user.click(await screen.findByRole('button', { name: 'Copy code' }));
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });

  test('renders no button without a clipboard', () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(
      <CodeBlock>
        <code>x</code>
      </CodeBlock>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Steps', () => {
  test('turns each h3 and what follows into a list item', () => {
    render(
      <Steps>
        <h3>Install</h3>
        <p>Run it.</p>
        <h3>Import</h3>
        <p>Use it.</p>
        <p>Done.</p>
      </Steps>,
    );
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveTextContent('ImportUse it.Done.');
  });
});

describe('CodeGroup', () => {
  test('shows one tab per block', async () => {
    const user = userEvent.setup();
    render(
      <CodeGroup titles={['Claude Code', 'Codex']}>
        <pre>claude</pre>
        <pre>codex</pre>
      </CodeGroup>,
    );
    expect(screen.getByRole('tabpanel')).toHaveTextContent('claude');
    await user.click(screen.getByRole('tab', { name: 'Codex' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('codex');
  });
});

describe('Kbd', () => {
  test('renders a kbd', () => {
    render(<Kbd>⌘K</Kbd>);
    expect(screen.getByText('⌘K').tagName).toBe('KBD');
  });
});

describe('StoryPreview', () => {
  const Button = (props: { label: string; tone?: string }) => <button data-tone={props.tone}>{props.label}</button>;
  const Frame = (Story: () => ReactNode) => <div data-testid="frame">{Story()}</div>;

  test('merges meta and story args and renders the component', () => {
    const stories = {
      default: { component: Button, args: { label: 'Meta', tone: 'neutral' } },
      Default: { args: { label: 'Story' } },
    };
    render(<StoryPreview stories={stories} name="Default" />);
    expect(screen.getByRole('button', { name: 'Story' })).toHaveAttribute('data-tone', 'neutral');
  });

  test('prefers the story render, then the meta render', () => {
    const stories = {
      default: { component: Button, render: () => <p>meta render</p> },
      Custom: { render: (args: { label?: string }) => <p>story render {args.label}</p>, args: { label: 'x' } },
      Plain: {},
    };
    render(
      <>
        <StoryPreview stories={stories} name="Custom" />
        <StoryPreview stories={stories} name="Plain" />
      </>,
    );
    expect(screen.getByText('story render x')).toBeInTheDocument();
    expect(screen.getByText('meta render')).toBeInTheDocument();
  });

  test('applies story then meta decorators', () => {
    const stories = {
      default: {
        component: Button,
        args: { label: 'x' },
        decorators: [(Story: () => ReactNode) => <section>{Story()}</section>],
      },
      Default: { decorators: [Frame] },
    };
    render(<StoryPreview stories={stories} name="Default" />);
    expect(screen.getByTestId('frame').closest('section')).not.toBeNull();
  });

  test('renders nothing for an unknown story', () => {
    const { container } = render(<StoryPreview stories={{ default: { component: Button } }} name="Nope" />);
    expect(container.innerHTML).toBe('');
  });
});

describe('PropsTable', () => {
  test('lists props with their type, default and required marker', () => {
    render(
      <PropsTable
        rows={[
          { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'Height.' },
          { name: 'label', type: 'string', required: true, description: 'Name.' },
        ]}
      />,
    );
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Prop',
      'Type',
      'Default',
      'Description',
    ]);
    expect(screen.getByRole('row', { name: /label/ })).toHaveTextContent('required');
  });
});

describe('server rendering', () => {
  test('every component renders on the server', () => {
    const html = renderToString(
      <>
        <Callout type="tip">t</Callout>
        <PackageManagerTabs command="add" args="x" />
        <CodeBlock>
          <code>x</code>
        </CodeBlock>
        <Steps>
          <h3>a</h3>
        </Steps>
        <CodeGroup titles={['a']}>
          <pre>a</pre>
        </CodeGroup>
        <Kbd>K</Kbd>
        <PropsTable rows={[]} />
        <StoryPreview stories={{ default: { component: () => <i>s</i> }, Default: {} }} name="Default" />
      </>,
    );
    expect(html).toContain('pnpm add x');
    expect(html).toContain('<i>s</i>');
  });
});

describe('scrollable regions', () => {
  test('a code block can take focus, so keyboard users can scroll it', () => {
    render(
      <CodeBlock>
        <code>const a = 1;</code>
      </CodeBlock>,
    );
    expect(screen.getByText('const a = 1;').closest('pre')).toHaveAttribute('tabindex', '0');
  });

  test('a table scrolls in a named, focusable region', () => {
    render(
      <TableScroll label="Props of Button">
        <table>
          <tbody>
            <tr>
              <td>x</td>
            </tr>
          </tbody>
        </table>
      </TableScroll>,
    );
    expect(screen.getByRole('region', { name: 'Props of Button' })).toHaveAttribute('tabindex', '0');
  });

  test('a props table is in such a region', () => {
    render(<PropsTable rows={[{ name: 'size', type: "'sm'", description: 'Size.' }]} />);
    expect(screen.getByRole('region', { name: 'Props' })).toHaveAttribute('tabindex', '0');
  });
});
