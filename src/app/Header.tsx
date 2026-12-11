import { GithubLogoIcon } from '@getnothing/icons';
import { IconButton } from '@getnothing/ui';

import { useI18n } from '../i18n/context.tsx';
import { localePrefix } from '../i18n/locales.ts';
import { withBase } from '../url.ts';
import { LocaleSwitcher } from './LocaleSwitcher.tsx';
import { HeaderLinks, MobileNav } from './MobileNav.tsx';
import { ProjectSwitcher } from './ProjectSwitcher.tsx';
import { SearchDialog } from './SearchDialog.tsx';
import type { SiteData } from './site-data.ts';
import { ThemeSwitch } from './ThemeSwitch.tsx';

/** Pages that go into the search index; a home-only site has none and shows no search. */
const SEARCHABLE = new Set(['content', 'generated', 'changelog']);

export function Header({ site, route }: { site: SiteData; route: string }) {
  const { config, sidebar } = site;
  const { locale, messages } = useI18n();
  const multilingual = config.locales.length > 1;
  const searchable = site.pages.some((page) => SEARCHABLE.has(page.kind));
  const current = withBase(config.base, route);
  const links = config.nav.map((link) => {
    const href = withBase(config.base, link.href);
    return { label: link.label, href, current: href === current };
  });
  return (
    <header className="nd-header">
      <div className="nd-header-inner">
        {(sidebar.length > 0 || links.length > 0 || multilingual) && (
          <MobileNav
            nodes={sidebar}
            route={route}
            base={config.base}
            links={[...links, { label: 'GitHub', href: config.repoUrl, current: false }]}
            locales={<LocaleSwitcher site={site} route={route} />}
          />
        )}
        <a className="nd-brand" href={withBase(config.base, `/${localePrefix(config, locale)}`)}>
          {config.title}
        </a>
        <ProjectSwitcher site={site} />
        {links.length > 0 && <HeaderLinks links={links} />}
        <div className="nd-header-actions">
          <LocaleSwitcher site={site} route={route} className="nd-header-locales" />
          {searchable && <SearchDialog base={config.base} index={`${localePrefix(config, locale)}search-index.json`} />}
          <ThemeSwitch />
          <IconButton className="nd-repo-link" asChild variant="ghost" aria-label={messages.header.repository}>
            <a href={config.repoUrl}>
              <GithubLogoIcon />
            </a>
          </IconButton>
        </div>
      </div>
    </header>
  );
}
