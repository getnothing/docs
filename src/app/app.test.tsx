// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { PROJECTS } from '../projects.ts';
import { App } from './App.tsx';
import { mdxComponents } from './mdx-components.tsx';
import { Content, siteData } from './test-utils.tsx';
import { themeScript } from './theme-script.ts';
import { Toc } from './Toc.tsx';

const TOC = [
  { id: 'install', text: 'Install', depth: 2 as const },
  { id: 'usage', text: 'Usage', depth: 2 as const },
];

function runThemeScript(): void {
  // oxlint-disable-next-line typescript/no-implied-eval, typescript/no-unsafe-call -- runs the inline script as <head> would
  new Function(themeScript)();
}

function renderApp(route: string, site = siteData()) {
  return render(<App site={site} route={route} Page={Content} pageProps={{}} toc={TOC} />);
}

let observed: Array<{ callback: IntersectionObserverCallback; elements: Element[] }> = [];

beforeEach(() => {
  observed = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      elements: Element[] = [];
      constructor(callback: IntersectionObserverCallback) {
        observed.push({ callback, elements: this.elements });
      }
      observe(element: Element) {
        this.elements.push(element);
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.removeAttribute('data-nt-mode');
});

describe('layout', () => {
  test('has one of each landmark and a skip link first', async () => {
    const user = userEvent.setup();
    renderApp('/getting-started/');
    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('navigation', { name: 'Docs' })).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#nd-main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'nd-main');
  });
});

describe('header', () => {
  test('switches between every project', async () => {
    const user = userEvent.setup();
    renderApp('/getting-started/');
    await user.click(screen.getByRole('button', { name: 'Switch project, current: nothing ui 0.11.0' }));
    const panel = screen.getByRole('dialog', { name: 'Projects' });
    for (const project of PROJECTS)
      expect(within(panel).getByRole('link', { name: new RegExp(project.name) })).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: /nothing ui/ })).toHaveAttribute('aria-current', 'page');
    expect(within(panel).getByRole('link', { name: /nothing icons/ })).toHaveTextContent('0.1.0');
    expect(within(panel).getByRole('link', { name: /nothing boilerplate/ })).toHaveTextContent('development');
  });

  test('links the repository', () => {
    renderApp('/getting-started/');
    expect(screen.getByRole('link', { name: 'GitHub repository' })).toHaveAttribute(
      'href',
      'https://github.com/getnothing/ui',
    );
  });

  test('prefixes nav links with the base', () => {
    renderApp('/getting-started/');
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Changelog' })).toHaveAttribute(
      'href',
      '/ui/changelog/',
    );
  });
});

describe('sidebar', () => {
  test('marks the current page and expands its group only', () => {
    renderApp('/components/popover/');
    const nav = screen.getByRole('navigation', { name: 'Docs' });
    expect(within(nav).getByRole('link', { name: 'Popover' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Popover' })).toHaveAttribute('href', '/ui/components/popover/');
    expect(within(nav).getByRole('button', { name: 'Components' })).toHaveAttribute('aria-expanded', 'true');
    expect(within(nav).getByRole('button', { name: 'Guides' })).toHaveAttribute('aria-expanded', 'false');
    expect(within(nav).queryByRole('link', { name: 'Theming' })).toBeNull();
  });

  test('toggles a group', async () => {
    const user = userEvent.setup();
    renderApp('/components/popover/');
    const nav = screen.getByRole('navigation', { name: 'Docs' });
    await user.click(within(nav).getByRole('button', { name: 'Guides' }));
    expect(within(nav).getByRole('link', { name: 'Theming' })).toBeInTheDocument();
  });

  test('saves its scroll position on navigation and restores it', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp('/components/popover/');
    const nav = screen.getByRole('navigation', { name: 'Docs' });
    nav.scrollTop = 120;
    await user.click(within(nav).getByRole('link', { name: 'Select' }));
    expect(sessionStorage.getItem('nd-sidebar')).toBe('120');
    unmount();
    renderApp('/components/select/');
    expect(screen.getByRole('navigation', { name: 'Docs' }).scrollTop).toBe(120);
  });
});

describe('table of contents', () => {
  test('links every heading and follows the reader', () => {
    render(<Toc items={TOC} />);
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    expect(within(nav).getByRole('link', { name: 'Usage' })).toHaveAttribute('href', '#usage');
    const spy = observed[0];
    act(() => {
      spy?.callback(
        [{ target: { id: 'usage' }, isIntersecting: true } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(within(nav).getByRole('link', { name: 'Usage' })).toHaveAttribute('aria-current', 'location');
    expect(within(nav).getByRole('link', { name: 'Install' })).not.toHaveAttribute('aria-current');
  });

  test('is left out with fewer than two headings', () => {
    const { container } = render(<Toc items={TOC.slice(0, 1)} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('opens from a button above the content on narrow screens', async () => {
    const user = userEvent.setup();
    renderApp('/getting-started/');
    await user.click(screen.getByRole('button', { name: 'On this page' }));
    expect(
      within(screen.getByRole('dialog', { name: 'On this page' })).getByRole('link', { name: 'Usage' }),
    ).toBeInTheDocument();
  });
});

describe('previous and next', () => {
  test('link the neighbouring pages', () => {
    renderApp('/components/popover/');
    expect(screen.getByRole('link', { name: 'Previous: Getting started' })).toHaveAttribute('rel', 'prev');
    expect(screen.getByRole('link', { name: 'Next: Select' })).toHaveAttribute('rel', 'next');
  });
});

describe('colour mode', () => {
  test('cycles system, light, dark and remembers it', async () => {
    const user = userEvent.setup();
    renderApp('/getting-started/');
    await user.click(screen.getByRole('button', { name: 'Colour mode: system' }));
    expect(document.documentElement).toHaveAttribute('data-nt-mode', 'light');
    expect(localStorage.getItem('nd-mode')).toBe('light');
    await user.click(screen.getByRole('button', { name: 'Colour mode: light' }));
    expect(document.documentElement).toHaveAttribute('data-nt-mode', 'dark');
    await user.click(screen.getByRole('button', { name: 'Colour mode: dark' }));
    expect(document.documentElement).toHaveAttribute('data-nt-mode', 'system');
  });

  test('the inline script applies the saved mode', () => {
    localStorage.setItem('nd-mode', 'dark');
    runThemeScript();
    expect(document.documentElement).toHaveAttribute('data-nt-mode', 'dark');
  });

  test('the inline script survives blocked storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(runThemeScript).not.toThrow();
    expect(document.documentElement).toHaveAttribute('data-nt-mode', 'system');
    vi.restoreAllMocks();
  });
});

describe('mobile navigation', () => {
  test('opens the sidebar in a dialog that closes on navigation', async () => {
    const user = userEvent.setup();
    renderApp('/components/popover/');
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const dialog = screen.getByRole('dialog', { name: 'Navigation' });
    await user.click(within(dialog).getByRole('link', { name: 'Select' }));
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).toBeNull();
  });
});

describe('home', () => {
  test('shows the hero, install command, actions and features', () => {
    renderApp('/');
    expect(screen.getByRole('heading', { level: 1, name: 'nothing ui' })).toBeInTheDocument();
    expect(screen.getByText('Accessible React components.')).toBeInTheDocument();
    expect(screen.getByText('pnpm add @getnothing/ui')).toBeInTheDocument();
    const start = screen.getByRole('link', { name: 'Get started' });
    expect(start).toHaveAttribute('href', '/ui/getting-started/');
    expect(start).toHaveClass('nt-button');
    expect(screen.getByRole('link', { name: 'Storybook' })).toHaveAttribute(
      'href',
      'https://getnothing.github.io/storybook/',
    );
    expect(screen.getByRole('heading', { name: 'Accessible' })).toBeInTheDocument();
  });

  test('draws feature icons from the icons the build resolved', () => {
    const Wheelchair = () => <svg data-testid="wheelchair" />;
    render(
      <App site={siteData()} route="/" Page={Content} pageProps={{}} toc={TOC} icons={{ wheelchair: Wheelchair }} />,
    );
    expect(screen.getByTestId('wheelchair').closest('li')).toHaveTextContent('Accessible');
  });

  test('runs the demo inside the device, captioned', () => {
    const Demo = () => <button type="button">Demo control</button>;
    render(<App site={siteData({ home: { demo: 'docs/_demo.tsx' } })} route="/" Page={Demo} pageProps={{}} toc={[]} />);
    const device = screen.getByRole('figure', { name: 'Live demo: nothing ui 0.11.0' });
    expect(within(device).getByRole('button', { name: 'Demo control' })).toBeInTheDocument();
  });

  test('has no device without a demo', () => {
    renderApp('/');
    expect(screen.queryByRole('figure')).toBeNull();
  });

  test('numbers the parts and lights the demo part a legend entry names', async () => {
    const user = userEvent.setup();
    const Demo = () => (
      <div data-nd-part="1">
        <button type="button">Theme</button>
      </div>
    );
    const home = {
      demo: 'docs/_demo.tsx',
      features: [
        { title: 'Themes', description: 'Four themes.' },
        { title: 'Accessible', description: 'APG patterns.' },
      ],
    };
    render(<App site={siteData({ home })} route="/" Page={Demo} pageProps={{}} toc={[]} />);
    const parts = screen.getByRole('list', { name: 'Parts' });
    const items = within(parts).getAllByRole('listitem');
    expect(items[0]?.textContent).toMatch(/^1\s*Themes/);
    expect(items[1]?.textContent).toMatch(/^2\s*Accessible/);
    const part = screen.getByRole('button', { name: 'Theme' }).parentElement!;
    expect(part).not.toHaveAttribute('data-lit');
    await user.hover(items[0]!);
    expect(part).toHaveAttribute('data-lit');
    expect(items[0]).toHaveAttribute('data-lit');
    await user.unhover(items[0]!);
    expect(part).not.toHaveAttribute('data-lit');
    await user.click(screen.getByRole('button', { name: 'Theme' }));
    expect(items[0]).toHaveAttribute('data-lit');
  });

  test('prints the spec sheet', () => {
    renderApp('/', siteData({ home: { specs: [{ label: 'Components', value: '12' }] } }));
    const specs = screen.getByRole('region', { name: 'Specifications' });
    expect(within(specs).getByRole('term')).toHaveTextContent('Components');
    expect(within(specs).getByRole('definition')).toHaveTextContent('12');
  });

  test('indexes the docs from the sidebar', () => {
    renderApp('/');
    const contents = screen.getByRole('navigation', { name: 'Contents' });
    expect(within(contents).getByRole('link', { name: 'Getting started' })).toHaveAttribute(
      'href',
      '/ui/getting-started/',
    );
    expect(within(contents).getByRole('heading', { name: 'Components' })).toBeInTheDocument();
    expect(within(contents).getByRole('link', { name: 'Select' })).toHaveAttribute('href', '/ui/components/select/');
  });

  test('signs the sheet with the revision and the source', () => {
    renderApp('/');
    const block = screen.getByRole('group', { name: 'Title block' });
    expect(block).toHaveTextContent('0.11.0');
    expect(within(block).getByRole('link', { name: 'getnothing/ui' })).toHaveAttribute(
      'href',
      'https://github.com/getnothing/ui',
    );
  });

  test('lists every project grouped on the org landing', () => {
    renderApp('/', siteData({ project: 'website', home: { projectGrid: true } }));
    for (const group of ['Libraries', 'Tools', 'Apps'])
      expect(screen.getByRole('heading', { level: 2, name: group })).toBeInTheDocument();
    const icons = screen.getByRole('heading', { level: 3, name: 'nothing icons' }).closest('li');
    expect(icons).toHaveTextContent('1,512 icons');
    expect(icons).toHaveTextContent('0.1.0');
  });

  test('renders inline code in project descriptions and lists docs and the landing as live', () => {
    renderApp('/', siteData({ project: 'website', home: { projectGrid: true } }));
    const ui = screen.getByRole('heading', { level: 3, name: 'nothing ui' }).closest('li');
    expect(ui?.querySelector('code')).toHaveTextContent('llms.txt');
    expect(ui).not.toHaveTextContent('`');
    for (const name of ['nothing docs', 'getnothing website']) {
      const card = screen.getByRole('heading', { level: 3, name }).closest('li');
      expect(card).not.toHaveTextContent('development');
      expect(within(card as HTMLElement).getByRole('link', { name })).toHaveAttribute(
        'href',
        `https://getnothing.github.io/${name === 'nothing docs' ? 'docs' : 'website'}/`,
      );
    }
  });
});

describe('doc page', () => {
  test('wraps the content and shows its metadata', () => {
    renderApp('/getting-started/');
    expect(screen.getByRole('heading', { level: 1, name: 'Getting started' })).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveAttribute('data-nd-content');
    expect(within(screen.getByRole('article')).getByRole('heading', { name: 'Install' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/getnothing/ui/edit/main/docs/getting-started.md',
    );
    expect(screen.getByText(/Updated/)).toHaveTextContent('Updated Dec 1, 2026');
  });

  test('shows where the page sits in the sidebar', () => {
    renderApp('/components/popover/');
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(crumbs).toHaveTextContent('Components');
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBe(crumbs);
  });

  test('leaves the metadata out when unknown', () => {
    renderApp('/components/popover/');
    expect(screen.queryByRole('link', { name: 'Edit on GitHub' })).toBeNull();
    expect(screen.queryByText(/Updated/)).toBeNull();
  });

  test('renders the 404', () => {
    renderApp('/404/');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '/ui/');
  });
});

describe('mdx components', () => {
  test('map every ui component and code blocks', () => {
    expect(mdxComponents).toHaveProperty('Button');
    expect(mdxComponents).toHaveProperty('Callout');
    expect(mdxComponents).toHaveProperty('PackageManagerTabs');
    expect(mdxComponents).not.toHaveProperty('cx');
    expect(mdxComponents.pre).toBeTypeOf('function');
  });
});

describe('server rendering', () => {
  test.each(['/', '/getting-started/', '/404/'])('%s renders on the server', (route) => {
    const html = renderToString(<App site={siteData()} route={route} Page={Content} pageProps={{}} toc={TOC} />);
    expect(html).toContain('nd-main');
  });
});
