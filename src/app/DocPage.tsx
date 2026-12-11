import { useMemo, type ComponentProps, type ComponentType } from 'react';

import type { TocItem } from '../config/types.ts';
import { breadcrumbs } from '../content/navigation.ts';
import { I18nProvider, useI18n } from '../i18n/context.tsx';
import { withBase } from '../url.ts';
import { localContentHref } from './localize.ts';
import { mdxComponents } from './mdx-components.tsx';
import { PageMeta } from './PageMeta.tsx';
import { PrevNext } from './PrevNext.tsx';
import type { SiteData, SitePage } from './site-data.ts';
import { Toc, TocPopover } from './Toc.tsx';

interface DocPageProps {
  site: SiteData;
  page: SitePage;
  // oxlint-disable-next-line typescript/no-explicit-any -- MDX modules and generated pages take different props
  Page: ComponentType<any>;
  pageProps: object;
  toc: TocItem[];
}

/** Says that the page is shown in another language, for want of a translation. */
export function UntranslatedNotice({ language }: { language: string }) {
  const { messages } = useI18n();
  return (
    <p className="nd-untranslated" role="note">
      {messages.notices.notTranslated(language)}
    </p>
  );
}

/** A documentation page: title, content (`data-nd-content`, indexed by search), metadata, pagination and TOC. */
export function DocPage({ site, page, Page, pageProps, toc }: DocPageProps) {
  const crumbs = breadcrumbs(site.sidebar, page.route);
  const { messages } = useI18n();
  const { defaultLocale } = site.config;
  // Shown untranslated: the shell speaks the page's locale, the content keeps its own language.
  const contentLang = page.translated ? undefined : defaultLocale;
  // Its links, compiled for the default locale, lead to the pages in the reader's locale.
  const components = useMemo(() => {
    if (page.translated) return mdxComponents;
    const local = localContentHref(site, page.locale);
    return {
      ...mdxComponents,
      a: ({ href, ...props }: ComponentProps<'a'>) => <a {...props} href={href === undefined ? href : local(href)} />,
    };
  }, [site, page.translated, page.locale]);
  return (
    <div className="nd-doc">
      <div className="nd-doc-main">
        {crumbs.length > 0 && (
          <nav className="nd-crumbs" aria-label={messages.breadcrumb}>
            <ol>
              {crumbs.map((crumb) => (
                <li key={crumb.label}>
                  {crumb.route ? <a href={withBase(site.config.base, crumb.route)}>{crumb.label}</a> : crumb.label}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {!page.translated && <UntranslatedNotice language={messages.languageNames[defaultLocale]} />}
        <article className="nd-article" data-nd-content="" lang={contentLang}>
          <h1>{page.title}</h1>
          {page.description && <p className="nd-lead">{page.description}</p>}
          <TocPopover items={toc} />
          {/* The content's components (callouts, copy buttons) speak the content's language. */}
          <I18nProvider locale={page.translated ? page.locale : defaultLocale}>
            <Page {...pageProps} components={components} />
          </I18nProvider>
        </article>
        <PageMeta editUrl={page.editUrl} updated={page.updated} />
        <PrevNext sidebar={site.sidebar} route={page.route} base={site.config.base} />
      </div>
      {toc.length > 1 && (
        <aside className="nd-toc-column">
          <Toc items={toc} />
        </aside>
      )}
    </div>
  );
}
