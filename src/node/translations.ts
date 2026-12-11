import { appendFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

import { loadConfig } from '../config/load.ts';
import { resolveConfig } from '../config/resolve.ts';
import type { Locale, ResolvedConfig } from '../config/types.ts';
import { isShallow, lastUpdated } from '../content/git.ts';
import { collectPages, type PageEntry } from '../content/routes.ts';

/** A page of a language that needs a translator. */
export interface TranslationIssue {
  locale: Locale;
  /** The page's route in that language. */
  route: string;
  /**
   * `untranslated`: the language shows the default language's page. `stale`: the original changed after its
   * translation.
   */
  status: 'untranslated' | 'stale';
  /** The file to translate from, relative to the root (`null` for the home, which lives in `docs.config.ts`). */
  source: string | null;
  /** The translation, relative to the root, when there is one. */
  translation: string | null;
  /** Dates of the last commits, for a stale page. */
  sourceUpdated?: string;
  translationUpdated?: string;
}

export interface TranslationReport {
  title: string;
  /** The languages other than the default one, in config order. */
  locales: Locale[];
  issues: TranslationIssue[];
  /** A shallow clone has no history to date files with: stale pages cannot be found. */
  shallow: boolean;
}

/** The file a page is read from, or the one its "Edit on GitHub" link opens for a generated page. */
function sourceFile(config: ResolvedConfig, page: PageEntry): string | null {
  if (page.kind === 'generated') {
    const path = page.generated?.editPath ?? page.generated?.module;
    return path === undefined ? null : join(config.root, path);
  }
  return page.kind === 'content' ? page.file : null;
}

const fromRoot = (config: ResolvedConfig, file: string | null) =>
  file === null ? null : relative(config.root, file).split(sep).join('/');

/** Lists, for each language but the default one, the pages it has not translated and the translations gone stale. */
export async function translationReport(config: ResolvedConfig): Promise<TranslationReport> {
  const others = config.locales.filter((locale) => locale !== config.defaultLocale);
  const shallow = others.length > 0 && (await isShallow(config.root));
  if (others.length === 0) return { title: config.title, locales: [], issues: [], shallow };
  const pages = await collectPages(config);
  const originals = new Map(
    pages.filter((page) => page.locale === config.defaultLocale).map((page) => [page.key, page] as const),
  );
  const issues: TranslationIssue[] = [];
  for (const locale of others) {
    for (const page of pages.filter((entry) => entry.locale === locale)) {
      // The changelog is never translated, the 404 always is.
      if (page.kind === 'changelog' || page.kind === 'not-found') continue;
      const original = originals.get(page.key);
      const source = original ? sourceFile(config, original) : null;
      if (!page.translated) {
        issues.push({
          locale,
          route: page.route,
          status: 'untranslated',
          source: fromRoot(config, source),
          translation: null,
        });
        continue;
      }
      const translation = sourceFile(config, page);
      if (shallow || source === null || translation === null || source === translation) continue;
      const [sourceUpdated, translationUpdated] = await Promise.all([lastUpdated(source), lastUpdated(translation)]);
      if (sourceUpdated === null || translationUpdated === null) continue;
      if (Date.parse(sourceUpdated) > Date.parse(translationUpdated)) {
        issues.push({
          locale,
          route: page.route,
          status: 'stale',
          source: fromRoot(config, source),
          translation: fromRoot(config, translation),
          sourceUpdated,
          translationUpdated,
        });
      }
    }
  }
  return { title: config.title, locales: others, issues, shallow };
}

const day = (iso: string | undefined) => iso?.slice(0, 10) ?? '';

/** The report as plain text, one block per language. */
export function formatReport(report: TranslationReport): string {
  if (report.locales.length === 0) return `${report.title}: one language, nothing to translate.`;
  const lines = [`${report.title}: translations`];
  for (const locale of report.locales) {
    const issues = report.issues.filter((issue) => issue.locale === locale);
    const untranslated = issues.filter((issue) => issue.status === 'untranslated').length;
    const stale = issues.length - untranslated;
    lines.push(
      '',
      issues.length === 0 ? `${locale}: up to date` : `${locale}: ${untranslated} untranslated, ${stale} stale`,
    );
    for (const issue of issues) {
      const detail =
        issue.status === 'stale'
          ? `${issue.translation ?? ''} (original changed ${day(issue.sourceUpdated)}, translation ${day(issue.translationUpdated)})`
          : (issue.source ?? 'docs.config.ts (translations)');
      lines.push(`  ${issue.status.padEnd(12)}  ${issue.route.padEnd(32)}  ${detail}`);
    }
  }
  if (report.shallow) {
    lines.push(
      '',
      'Shallow clone: no history to date files with, stale translations were not looked for (fetch-depth: 0).',
    );
  }
  return lines.join('\n');
}

/** GitHub Actions workflow commands: one warning annotation per page. */
export function githubAnnotations(report: TranslationReport): string[] {
  const escape = (text: string) => text.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  const annotations = report.issues.map((issue) => {
    const file = issue.status === 'stale' ? issue.translation : (issue.source ?? 'docs.config.ts');
    const message =
      issue.status === 'stale'
        ? `${issue.route} is stale: ${issue.source ?? 'its original'} changed after this translation`
        : `${issue.route} is not translated into ${issue.locale}: the page shows the original`;
    const title = issue.status === 'stale' ? 'Stale translation' : 'Untranslated page';
    return `::warning file=${file ?? ''},title=${title}::${escape(message)}`;
  });
  if (report.shallow) {
    annotations.push(
      '::notice title=Translations::Shallow clone: stale translations were not looked for (fetch-depth: 0)',
    );
  }
  return annotations;
}

/** A Markdown summary for `$GITHUB_STEP_SUMMARY`. */
export function markdownSummary(report: TranslationReport): string {
  const lines = [`### Translations of ${report.title}`, ''];
  if (report.issues.length === 0) {
    lines.push(
      report.locales.length === 0 ? 'One language: nothing to translate.' : 'Every page is translated and up to date.',
    );
  } else {
    lines.push('| Language | Page | Status | File |', '| --- | --- | --- | --- |');
    for (const issue of report.issues) {
      const file = issue.status === 'stale' ? issue.translation : issue.source;
      lines.push(
        `| ${issue.locale} | \`${issue.route}\` | ${issue.status} | ${file ? `\`${file}\`` : 'docs.config.ts'} |`,
      );
    }
  }
  if (report.shallow) lines.push('', '_Shallow clone: stale translations were not looked for._');
  return `${lines.join('\n')}\n`;
}

export interface TranslationsOptions {
  root: string;
  /** Exit code 1 when a page is listed (default: 0 whatever the report). */
  strict?: boolean;
  env?: NodeJS.ProcessEnv;
  log?: (line: string) => void;
}

/** `nothing-docs i18n`: prints the report (as annotations too under GitHub Actions) and returns the exit code. */
export async function translations(options: TranslationsOptions): Promise<number> {
  const env = options.env ?? process.env;
  const log = options.log ?? console.log;
  const config = await resolveConfig(options.root, await loadConfig(options.root), env);
  const report = await translationReport(config);
  log(formatReport(report));
  if (env.GITHUB_ACTIONS === 'true') {
    for (const annotation of githubAnnotations(report)) log(annotation);
    if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, markdownSummary(report));
  }
  return options.strict === true && report.issues.length > 0 ? 1 : 0;
}
