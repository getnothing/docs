import { Badge, Button } from '@getnothing/ui';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';

import { readableOn } from '../color.ts';
import { CodeBlock } from '../components/code-block.tsx';
import type { SidebarNode } from '../content/navigation.ts';
import { useI18n } from '../i18n/context.tsx';
import { LOCALE_INFO } from '../i18n/locales.ts';
import { PROJECT_ACCENTS, PROJECTS, projectDescription, projectHref, type Project } from '../projects.ts';
import { withBase } from '../url.ts';
import { UntranslatedNotice } from './DocPage.tsx';
import type { FeatureIcons } from './page-module.ts';
import { projectVersion } from './ProjectSwitcher.tsx';
import type { SiteData, SitePage } from './site-data.ts';

const GROUPS: Array<Project['group']> = ['Libraries', 'Tools', 'Apps'];

/** The part number an element of the demo (`data-nd-part`) or of the legend (`data-nd-legend`) carries. */
function partOf(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const element = target.closest('[data-nd-part], [data-nd-legend]');
  return element?.getAttribute('data-nd-part') ?? element?.getAttribute('data-nd-legend') ?? null;
}

/**
 * The home page, a sheet of the project's manual: the hero with the live device, the numbered parts, the spec sheet,
 * the docs' contents and, on the org landing, the rack of every project.
 */
export function Home({
  site,
  page,
  icons = {},
  children,
}: {
  site: SiteData;
  /** The home in its locale; untranslated, it carries a notice. */
  page?: SitePage | undefined;
  icons?: FeatureIcons | undefined;
  children?: ReactNode;
}) {
  const { config } = site;
  const { messages } = useI18n();
  const text = messages.home;
  const home = config.home ?? {};
  // Untranslated, the config's text keeps the default locale's language among the shell's.
  const contentLang = page && !page.translated ? config.defaultLocale : undefined;
  const root = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState<string | null>(null);

  // The demo is the project's markup: its parts are lit through the DOM, the legend through React.
  useEffect(() => {
    for (const part of root.current?.querySelectorAll('[data-nd-part]') ?? [])
      part.toggleAttribute('data-lit', part.getAttribute('data-nd-part') === lit);
  }, [lit]);

  const enter = (event: SyntheticEvent) => setLit(partOf(event.target));
  const leave = (event: { relatedTarget: EventTarget | null }) => setLit(partOf(event.relatedTarget));
  const features = home.features ?? [];
  const showContents = home.contents !== false && site.sidebar.length > 0;

  return (
    <div ref={root} className="nd-home" onPointerOver={enter} onPointerOut={leave} onFocus={enter} onBlur={leave}>
      {page && !page.translated && <UntranslatedNotice language={messages.languageNames[config.defaultLocale]} />}
      <section className="nd-hero" data-device={home.demo ? '' : undefined} aria-labelledby="nd-home-title">
        <div className="nd-hero-copy" lang={contentLang}>
          <h1 id="nd-home-title">{config.title}</h1>
          <p className="nd-tagline">{config.tagline}</p>
          {home.install && (
            <div className="nd-install">
              <CodeBlock>
                <code>{home.install}</code>
              </CodeBlock>
            </div>
          )}
          {home.actions && home.actions.length > 0 && (
            <div className="nd-actions">
              {home.actions.map((action) => (
                <Button
                  key={action.href}
                  asChild
                  size="lg"
                  variant={action.variant === 'secondary' ? 'outline' : 'solid'}
                  tone={action.variant === 'secondary' ? 'neutral' : 'primary'}
                >
                  <a href={withBase(config.base, action.href)}>{action.label}</a>
                </Button>
              ))}
            </div>
          )}
        </div>
        {home.demo && (
          <figure
            className="nd-device"
            aria-label={text.liveDemo([config.title, config.version].filter(Boolean).join(' '))}
          >
            <div className="nd-device-bar" aria-hidden>
              <span className="nd-device-led" />
              <span>{text.live}</span>
              <span className="nd-device-model">{config.title}</span>
              {config.version && (
                <span>
                  {text.revisionShort} {config.version}
                </span>
              )}
            </div>
            <div className="nd-device-screen">{children}</div>
          </figure>
        )}
        <TitleBlock site={site} />
      </section>

      {features.length > 0 && (
        <section className="nd-band nd-parts" aria-labelledby="nd-parts-title">
          <h2 id="nd-parts-title">{text.parts}</h2>
          <ol className="nd-parts-list" aria-labelledby="nd-parts-title" lang={contentLang}>
            {features.map((feature, index) => {
              const part = String(index + 1);
              const FeatureIcon = feature.icon ? icons[feature.icon] : undefined;
              return (
                <li key={feature.title} data-nd-legend={part} data-lit={lit === part ? '' : undefined}>
                  <span className="nd-marker" aria-hidden>
                    {part}
                  </span>
                  <div>
                    <h3>
                      {FeatureIcon && <FeatureIcon className="nd-feature-icon" aria-hidden />}
                      {feature.title}
                    </h3>
                    <p>{feature.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {home.specs && home.specs.length > 0 && (
        <section className="nd-band nd-specs" aria-labelledby="nd-specs-title">
          <h2 id="nd-specs-title">{text.specifications}</h2>
          <dl lang={contentLang}>
            {home.specs.map((spec) => (
              <div key={spec.label}>
                <dt>{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {showContents && <Contents sidebar={site.sidebar} base={config.base} />}
      {home.projectGrid && <Rack site={site} />}
    </div>
  );
}

/** The corner of the sheet: project, revision, licence and source, as on a drawing. */
function TitleBlock({ site }: { site: SiteData }) {
  const { config } = site;
  const text = useI18n().messages.home;
  return (
    <div className="nd-title-block" role="group" aria-label={text.titleBlock}>
      <dl>
        <div>
          <dt>{text.project}</dt>
          <dd>{config.title}</dd>
        </div>
        {config.version && (
          <div>
            <dt>{text.revision}</dt>
            <dd>{config.version}</dd>
          </div>
        )}
        <div>
          <dt>{text.licence}</dt>
          <dd>MIT</dd>
        </div>
        <div>
          <dt>{text.source}</dt>
          <dd>
            <a href={config.repoUrl}>{config.repo}</a>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function leaves(nodes: SidebarNode[]): Array<{ label: string; route: string }> {
  return nodes.flatMap((node) => [
    ...(node.route ? [{ label: node.label, route: node.route }] : []),
    ...leaves(node.children ?? []),
  ]);
}

/** The docs' table of contents: one chapter per top-level sidebar entry. */
function Contents({ sidebar, base }: { sidebar: SidebarNode[]; base: string }) {
  const { contents } = useI18n().messages.home;
  return (
    <nav className="nd-band nd-contents" aria-labelledby="nd-contents-title">
      <h2 id="nd-contents-title">{contents}</h2>
      <ol className="nd-chapters">
        {sidebar.map((node, index) => {
          const pages = leaves(node.children ?? []);
          return (
            <li key={node.label} className="nd-chapter">
              <span className="nd-chapter-number" aria-hidden>
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{node.route ? <a href={withBase(base, node.route)}>{node.label}</a> : node.label}</h3>
              {pages.length > 0 && (
                <ul>
                  {pages.map((page) => (
                    <li key={page.route}>
                      <a href={withBase(base, page.route)}>{page.label}</a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** `inline code` in a project description becomes <code>. */
function inlineCode(text: string): ReactNode[] {
  return text
    .split(/(`[^`]+`)/)
    .map((part, index) => (/^`[^`]+`$/.test(part) ? <code key={index}>{part.slice(1, -1)}</code> : part));
}

/** The org landing: every project as a module in a rack, each on its own faceplate colour. */
function Rack({ site }: { site: SiteData }) {
  const { locale, messages } = useI18n();
  return (
    <div className="nd-rack">
      {GROUPS.map((group) => (
        <section key={group} className="nd-band" aria-labelledby={`nd-projects-${group}`}>
          <h2 id={`nd-projects-${group}`}>{messages.projects.groups[group]}</h2>
          <ul>
            {PROJECTS.filter((project) => project.group === group).map((project) => {
              const version = projectVersion(site, project.id);
              const accent = PROJECT_ACCENTS[project.id];
              const plate: CSSProperties & Record<'--nd-module' | '--nd-module-ink', string> = {
                '--nd-module': accent,
                '--nd-module-ink': readableOn(accent),
              };
              return (
                <li key={project.id} className="nd-module" style={plate}>
                  <span className="nd-module-plate" aria-hidden>
                    {project.id}
                  </span>
                  <div className="nd-module-body">
                    <h3>
                      <a href={projectHref(project, locale)}>{project.name}</a>
                    </h3>
                    <p>{inlineCode(projectDescription(project, site.iconCount, LOCALE_INFO[locale].intl, locale))}</p>
                  </div>
                  <p className="nd-module-meta">
                    {version && <span>{version}</span>}
                    {project.status !== 'live' && (
                      <Badge variant="soft" size="sm" tone={project.status === 'development' ? 'warning' : 'neutral'}>
                        {messages.projects.status[project.status]}
                      </Badge>
                    )}
                    <a href={project.repo}>{messages.home.repository}</a>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
