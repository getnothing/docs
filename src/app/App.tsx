import type { ComponentType } from 'react';

import type { TocItem } from '../config/types.ts';
import { I18nProvider, useI18n } from '../i18n/context.tsx';
import { localeRoute } from '../i18n/locales.ts';
import { withBase } from '../url.ts';
import { DocPage } from './DocPage.tsx';
import { Header } from './Header.tsx';
import { Home } from './Home.tsx';
import { LandingHint } from './LocaleSwitcher.tsx';
import { localize } from './localize.ts';
import { NotFound } from './NotFound.tsx';
import type { FeatureIcons } from './page-module.ts';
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
  /** Icons of the home features, by name. */
  icons?: FeatureIcons | undefined;
}

/** The whole page in its locale: skip link, header, sidebar, main content and footer. */
export function App(props: AppProps) {
  const page = props.site.pages.find((entry) => entry.route === props.route) ?? NOT_FOUND;
  return (
    <I18nProvider locale={page.locale}>
      <Shell {...props} site={localize(props.site, page.locale)} />
    </I18nProvider>
  );
}

function Shell({ site, route, Page, pageProps, toc, icons }: AppProps) {
  const { messages } = useI18n();
  const page = site.pages.find((entry) => entry.route === route) ?? NOT_FOUND;
  const content = () => {
    if (page.kind === 'home')
      return (
        <Home site={site} page={page} icons={icons}>
          <Page {...pageProps} />
        </Home>
      );
    if (page.kind === 'not-found')
      return <NotFound home={withBase(site.config.base, localeRoute(site.config, '/', page.locale))} />;
    return <DocPage site={site} page={page} Page={Page} pageProps={pageProps} toc={toc} />;
  };
  const withSidebar = site.sidebar.length > 0 && page.kind !== 'home';
  return (
    <div className="nd-app" data-layout={page.kind === 'home' ? 'home' : 'doc'}>
      <a className="nd-skip" href="#nd-main">
        {messages.skipToContent}
      </a>
      <Header site={site} route={route} />
      {page.route === '/' && <LandingHint site={site} />}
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
        <div className="nd-footer-inner">
          <p className="nd-footer-brand">{site.config.title}</p>
          <p>
            <a href={site.config.repoUrl}>{site.config.repo}</a> · {messages.footer.licence} ·{' '}
            {messages.footer.builtWith} <a href="https://docs.getnothing.dev/">nothing docs</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
