// The home's live demo, a docs.config console: pick an accent, a theme and a mode, and a miniature home of the site
// follows, next to the docs.config.ts lines that ask for it. The ink and the contrast are computed by the shell's own
// colour code (src/color.ts), from the project colours the shell ships (src/projects.ts).
import { Switch, Tabs, TabsContent, TabsList, TabsTrigger } from '@getnothing/ui';

import '@getnothing/ui/themes/editorial.css';
import '@getnothing/ui/themes/neo-brutalist.css';
import '@getnothing/ui/themes/neutral.css';
import { useEffect, useState, type CSSProperties } from 'react';

import { contrastRatio, DARK_INK, readableOn } from '../src/color.ts';
import type { ProjectId, ThemeName } from '../src/config/types.ts';
import { useI18n } from '../src/i18n/context.tsx';
import { PROJECT_ACCENTS } from '../src/projects.ts';

import './_demo.css';

const THEMES: ThemeName[] = ['site', 'neutral', 'editorial', 'neo-brutalist'];
/** A few projects' faceplate colours; `docs` is this site's default. */
const SWATCHES: ProjectId[] = ['docs', 'ui', 'icons', 'cli', 'mcp', 'config'];

// The console's words in each language. The docs.config.ts excerpt is code and stays English, comments included.
const en = {
  accent: 'Accent',
  dark: 'Dark',
  theme: 'Theme',
  mode: (dark: boolean): string => (dark ? 'dark' : 'light'),
  preview: (theme: string, mode: string, accent: string) =>
    `The home of nothing docs in the ${theme} theme, ${mode}, accent ${accent}`,
  docs: 'Docs',
  releases: 'Releases',
  tagline: 'Documentation sites for every getnothing project.',
  getStarted: 'Get started',
  live: 'Live',
  ink: 'Ink',
  inkTone: (dark: boolean): string => (dark ? 'dark' : 'light'),
  contrast: 'Contrast',
  modeLabel: 'Mode',
};
type Copy = typeof en;

const fr: Copy = {
  accent: 'Accent',
  dark: 'Sombre',
  theme: 'Thème',
  mode: (dark) => (dark ? 'sombre' : 'clair'),
  preview: (theme, mode, accent) => `L’accueil de nothing docs avec le thème ${theme}, ${mode}, accent ${accent}`,
  docs: 'Documentation',
  releases: 'Versions',
  tagline: 'Des sites de documentation pour chaque projet getnothing.',
  getStarted: 'Bien démarrer',
  live: 'Direct',
  ink: 'Encre',
  inkTone: (dark) => (dark ? 'sombre' : 'claire'),
  contrast: 'Contraste',
  modeLabel: 'Mode',
};

const es: Copy = {
  accent: 'Acento',
  dark: 'Oscuro',
  theme: 'Tema',
  mode: (dark) => (dark ? 'oscuro' : 'claro'),
  preview: (theme, mode, accent) => `El inicio de nothing docs con el tema ${theme}, ${mode}, acento ${accent}`,
  docs: 'Documentación',
  releases: 'Versiones',
  tagline: 'Sitios de documentación para cada proyecto de getnothing.',
  getStarted: 'Primeros pasos',
  live: 'En vivo',
  ink: 'Tinta',
  inkTone: (dark) => (dark ? 'oscura' : 'clara'),
  contrast: 'Contraste',
  modeLabel: 'Modo',
};

const COPY = { en, fr, es };

type Plate = CSSProperties & Record<'--docs-demo-accent' | '--docs-demo-ink', string>;

/** A config line: changed from the default, it is marked. */
function Line({ name, value, fallback }: { name: string; value: string; fallback: string }) {
  const line = `${name}: '${value}',`;
  if (value === fallback) {
    return (
      <>
        {'  '}
        {line}
        <span className="docs-demo-comment">{' // default'}</span>
        {'\n'}
      </>
    );
  }
  return (
    <>
      {'  '}
      <mark>{line}</mark>
      {'\n'}
    </>
  );
}

export default function Demo() {
  const copy = COPY[useI18n().locale];
  const [project, setProject] = useState<ProjectId>('docs');
  const [theme, setTheme] = useState<ThemeName>('site');
  const [dark, setDark] = useState(false);
  const accent = PROJECT_ACCENTS[project];
  const ink = readableOn(accent);
  const plate: Plate = { '--docs-demo-accent': accent, '--docs-demo-ink': ink };

  // Start in the page's own mode; the switch takes over from there.
  useEffect(() => {
    const mode = document.documentElement.getAttribute('data-nt-mode');
    setDark(mode === 'dark' || (mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));
  }, []);

  return (
    <Tabs
      className="docs-demo"
      value={theme}
      onValueChange={(value) => setTheme(THEMES.find((name) => name === value) ?? 'site')}
      variant="pills"
      size="sm"
    >
      <div className="docs-demo-controls">
        <fieldset data-nd-part="1" className="docs-demo-swatches">
          <legend className="docs-demo-hidden">{copy.accent}</legend>
          {SWATCHES.map((id) => {
            const swatch: CSSProperties & Record<'--docs-demo-swatch', string> = {
              '--docs-demo-swatch': PROJECT_ACCENTS[id],
            };
            return (
              <label key={id} className="docs-demo-swatch" style={swatch}>
                <input
                  type="radio"
                  name="docs-demo-accent"
                  value={id}
                  checked={project === id}
                  onChange={() => setProject(id)}
                />
                <span className="docs-demo-chip" aria-hidden="true" />
                <span className="docs-demo-hidden">
                  {id} {PROJECT_ACCENTS[id]}
                </span>
              </label>
            );
          })}
        </fieldset>
        <div data-nd-part="2" className="docs-demo-mode">
          <Switch id="docs-demo-dark" checked={dark} onCheckedChange={setDark} size="sm" />
          <label htmlFor="docs-demo-dark">{copy.dark}</label>
        </div>
        <div data-nd-part="3" className="docs-demo-themes">
          <TabsList aria-label={copy.theme}>
            {THEMES.map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </div>

      {THEMES.map((name) => (
        <TabsContent key={name} value={name} className="docs-demo-panel">
          <div data-nd-part="4" className="docs-demo-frame">
            <div
              className="docs-demo-site"
              data-nt-theme={name}
              data-nt-mode={dark ? 'dark' : 'light'}
              style={plate}
              role="img"
              aria-label={copy.preview(name, copy.mode(dark), accent)}
            >
              <div className="docs-demo-header">
                <span className="docs-demo-brand">nothing docs</span>
                <span className="docs-demo-nav">{copy.docs}</span>
                <span className="docs-demo-nav">{copy.releases}</span>
              </div>
              <div className="docs-demo-hero">
                <div className="docs-demo-copy">
                  <span className="docs-demo-title">nothing docs</span>
                  <span className="docs-demo-tagline">{copy.tagline}</span>
                  <span className="docs-demo-key">{copy.getStarted}</span>
                </div>
                <div className="docs-demo-device">
                  <span className="docs-demo-bar">{copy.live}</span>
                  <span className="docs-demo-screen">
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              </div>
              <div className="docs-demo-parts">
                {[1, 2, 3].map((part) => (
                  <span key={part}>
                    <span className="docs-demo-marker">{part}</span>
                    <span className="docs-demo-rule" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      ))}

      <div className="docs-demo-out">
        <pre data-nd-part="5" className="docs-demo-config">
          <code>
            <span className="docs-demo-comment">{'// docs.config.ts\n'}</span>
            {'export default {\n'}
            {"  project: 'docs',\n"}
            {"  title: 'nothing docs',\n"}
            <Line name="theme" value={theme} fallback="site" />
            <Line name="accent" value={accent} fallback={PROJECT_ACCENTS.docs} />
            {'  …\n'}
            {'} satisfies DocsConfig;\n'}
            <span className="docs-demo-comment">{'// Light or dark: each reader picks it in the header.'}</span>
          </code>
        </pre>

        <dl className="nd-readout" data-nd-part="6" aria-live="polite">
          <div>
            <dt>{copy.accent}</dt>
            <dd>{accent}</dd>
          </div>
          <div>
            <dt>{copy.ink}</dt>
            <dd>
              {ink} ({copy.inkTone(ink === DARK_INK)})
            </dd>
          </div>
          <div>
            <dt>{copy.contrast}</dt>
            <dd>{contrastRatio(accent, ink).toFixed(2)}:1</dd>
          </div>
          <div>
            <dt>{copy.modeLabel}</dt>
            <dd>{copy.mode(dark)}</dd>
          </div>
        </dl>
      </div>
    </Tabs>
  );
}
