import type { ComponentType, ReactNode } from 'react';

import type { TocItem } from '../config/types.ts';
import { DocPage } from './DocPage.tsx';
import { Header } from './Header.tsx';
import { Home } from './Home.tsx';
import { NotFound } from './NotFound.tsx';
import { Sidebar } from './Sidebar.tsx';
import { NOT_FOUND, type SiteData } from './site-data.ts';

export interface AppProps {
  site: SiteData;
  route: string;
  /** The page module's component: MDX content, a generated page, or the home demo. */
  // oxlint-disable-next-line typescript/no-explicit-any -- MDX modules and generated pages take different props
  Page: ComponentType<any>;
  pageProps: object;
  toc: TocItem[];
  /** Header actions before the colour-mode switch (the search button). */
  headerActions?: ReactNode;
}

/** The whole page: skip link, header, sidebar, main content and footer. */
export function App({ site, route, Page, pageProps, toc, headerActions }: AppProps) {
  const page = site.pages.find((entry) => entry.route === route) ?? NOT_FOUND;
  const content = () => {
    if (page.kind === 'home')
      return (
        <Home site={site}>
          <Page {...pageProps} />
        </Home>
      );
    if (page.kind === 'not-found') return <NotFound base={site.config.base} />;
    return <DocPage site={site} page={page} Page={Page} pageProps={pageProps} toc={toc} />;
  };
  const withSidebar = site.sidebar.length > 0 && page.kind !== 'home';
  return (
    <div className="nd-app" data-layout={page.kind === 'home' ? 'home' : 'doc'}>
      <a className="nd-skip" href="#nd-main">
        Skip to content
      </a>
      <Header site={site} route={route} actions={headerActions} />
      <div className="nd-body" data-sidebar={withSidebar ? '' : undefined}>
        {withSidebar && (
          <div className="nd-sidebar-column">
            <Sidebar nodes={site.sidebar} route={page.route} base={site.config.base} />
          </div>
        )}
        <main id="nd-main" className="nd-main" tabIndex={-1}>
          {content()}
        </main>
      </div>
      <footer className="nd-footer">
        <p>
          <a href={site.config.repoUrl}>{site.config.repo}</a> · MIT licence · Built with{' '}
          <a href="https://getnothing.github.io/docs/">nothing docs</a>
        </p>
      </footer>
    </div>
  );
}
