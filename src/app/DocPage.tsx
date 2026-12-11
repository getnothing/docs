import type { ComponentType } from 'react';

import type { TocItem } from '../config/types.ts';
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

/** A documentation page: title, content (`data-nd-content`, indexed by search), metadata, pagination and TOC. */
export function DocPage({ site, page, Page, pageProps, toc }: DocPageProps) {
  return (
    <div className="nd-doc">
      <div className="nd-doc-main">
        <article className="nd-article" data-nd-content="">
          <h1>{page.title}</h1>
          {page.description && <p className="nd-lead">{page.description}</p>}
          <TocPopover items={toc} />
          <Page {...pageProps} components={mdxComponents} />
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
