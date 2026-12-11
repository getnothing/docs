'use client';

import { CaretUpDownIcon } from '@getnothing/icons';
import { Badge, Button, Popover, PopoverContent, PopoverTrigger } from '@getnothing/ui';
import { useId } from 'react';

import { useI18n } from '../i18n/context.tsx';
import { PROJECTS, projectHref, type Project } from '../projects.ts';
import type { SiteData } from './site-data.ts';

const GROUPS: Array<Project['group']> = ['Libraries', 'Tools', 'Apps'];
const STATUS_TONE = { development: 'warning', planned: 'neutral' } as const;

/** The version shown for a project: the site's own for the current one, else the monorepo's. */
export function projectVersion(site: SiteData, id: Project['id']): string | undefined {
  return (id === site.config.project ? site.config.version : null) ?? site.versions[id];
}

/** Popover listing every getnothing project; the current one is marked. */
export function ProjectSwitcher({ site }: { site: SiteData }) {
  const id = useId();
  const { locale, messages } = useI18n();
  const text = messages.projects;
  const current = PROJECTS.find((project) => project.id === site.config.project);
  const version = projectVersion(site, site.config.project);
  const name = [current?.name ?? site.config.title, version].filter(Boolean).join(' ');
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          className="nd-switcher-trigger"
          variant="ghost"
          size="sm"
          aria-label={text.switchProject(name)}
          endIcon={<CaretUpDownIcon />}
        >
          {version ?? text.label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="nd-switcher" aria-label={text.label} align="start">
        {GROUPS.map((group) => (
          <div key={group} className="nd-switcher-group">
            <p id={`${id}-${group}`} className="nd-switcher-label">
              {text.groups[group]}
            </p>
            <ul aria-labelledby={`${id}-${group}`}>
              {PROJECTS.filter((project) => project.group === group).map((project) => {
                const projectVersionText = projectVersion(site, project.id);
                return (
                  <li key={project.id}>
                    <a
                      className="nd-switcher-link"
                      href={projectHref(project, locale)}
                      aria-current={project.id === site.config.project ? 'page' : undefined}
                    >
                      <span className="nd-switcher-name">{project.name}</span>
                      {projectVersionText && <span className="nd-switcher-version">{projectVersionText}</span>}
                      {project.status !== 'live' && (
                        <Badge variant="soft" size="sm" tone={STATUS_TONE[project.status]}>
                          {text.status[project.status]}
                        </Badge>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
