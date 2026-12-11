import { Badge, Button } from '@getnothing/ui';
import type { ReactNode } from 'react';

import { CodeBlock } from '../components/code-block.tsx';
import { PROJECTS, projectDescription, type Project } from '../projects.ts';
import { withBase } from '../url.ts';
import type { FeatureIcons } from './page-module.ts';
import { projectVersion } from './ProjectSwitcher.tsx';
import type { SiteData } from './site-data.ts';

const GROUPS: Array<Project['group']> = ['Libraries', 'Tools', 'Apps'];

/** The home page from config: hero, install command, actions, features, the demo (`children`) and the project grid. */
export function Home({
  site,
  icons = {},
  children,
}: {
  site: SiteData;
  icons?: FeatureIcons | undefined;
  children?: ReactNode;
}) {
  const { config } = site;
  const home = config.home ?? {};
  return (
    <div className="nd-home">
      <section className="nd-hero">
        <h1>{config.title}</h1>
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
      </section>
      {children}
      {home.features && home.features.length > 0 && (
        <ul className="nd-features">
          {home.features.map((feature) => {
            const FeatureIcon = feature.icon ? icons[feature.icon] : undefined;
            return (
              <li key={feature.title}>
                {FeatureIcon && <FeatureIcon className="nd-feature-icon" aria-hidden />}
                <h2>{feature.title}</h2>
                <p>{feature.description}</p>
              </li>
            );
          })}
        </ul>
      )}
      {home.projectGrid && <ProjectGrid site={site} />}
    </div>
  );
}

/** `inline code` in a project description becomes <code>. */
function inlineCode(text: string): ReactNode[] {
  return text
    .split(/(`[^`]+`)/)
    .map((part, index) => (/^`[^`]+`$/.test(part) ? <code key={index}>{part.slice(1, -1)}</code> : part));
}

function ProjectGrid({ site }: { site: SiteData }) {
  return (
    <div className="nd-projects">
      {GROUPS.map((group) => (
        <section key={group} aria-labelledby={`nd-projects-${group}`}>
          <h2 id={`nd-projects-${group}`}>{group}</h2>
          <ul>
            {PROJECTS.filter((project) => project.group === group).map((project) => {
              const version = projectVersion(site, project.id);
              return (
                <li key={project.id} className="nd-project">
                  <h3>
                    <a href={project.site ?? project.repo}>{project.name}</a>
                  </h3>
                  <p>{inlineCode(projectDescription(project, site.iconCount))}</p>
                  <p className="nd-project-meta">
                    {version && <span>{version}</span>}
                    {project.status !== 'live' && (
                      <Badge variant="soft" size="sm" tone={project.status === 'development' ? 'warning' : 'neutral'}>
                        {project.status}
                      </Badge>
                    )}
                    <a href={project.repo}>Repository</a>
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
