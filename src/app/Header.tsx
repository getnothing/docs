import { GithubLogoIcon } from '@getnothing/icons';
import { IconButton } from '@getnothing/ui';

import { withBase } from '../url.ts';
import { MobileNav } from './MobileNav.tsx';
import { ProjectSwitcher } from './ProjectSwitcher.tsx';
import { SearchDialog } from './SearchDialog.tsx';
import type { SiteData } from './site-data.ts';
import { ThemeSwitch } from './ThemeSwitch.tsx';

/** Pages that go into the search index; a home-only site has none and shows no search. */
const SEARCHABLE = new Set(['content', 'generated', 'changelog']);

export function Header({ site, route }: { site: SiteData; route: string }) {
  const { config, sidebar } = site;
  const searchable = site.pages.some((page) => SEARCHABLE.has(page.kind));
  return (
    <header className="nd-header">
      <div className="nd-header-inner">
        {sidebar.length > 0 && <MobileNav nodes={sidebar} route={route} base={config.base} />}
        <a className="nd-brand" href={config.base}>
          <span className="nd-brand-mark" aria-hidden />
          {config.title}
        </a>
        <ProjectSwitcher site={site} />
        {config.nav.length > 0 && (
          <nav className="nd-header-nav" aria-label="Main">
            <ul>
              {config.nav.map((link) => {
                const href = withBase(config.base, link.href);
                return (
                  <li key={link.href}>
                    <a href={href} aria-current={href === withBase(config.base, route) ? 'page' : undefined}>
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
        <div className="nd-header-actions">
          {searchable && <SearchDialog base={config.base} />}
          <ThemeSwitch />
          <IconButton asChild variant="ghost" aria-label="GitHub repository">
            <a href={config.repoUrl}>
              <GithubLogoIcon />
            </a>
          </IconButton>
        </div>
      </div>
    </header>
  );
}
