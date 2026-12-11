#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { build } from './node/build.ts';
import { dev } from './node/dev.ts';
import { preview } from './node/preview.ts';
import { translations } from './node/translations.ts';

const USAGE = `Usage: nothing-docs <dev|build|preview|i18n> [--root <dir>] [--out <dir>] [--port <n>] [--strict]

  dev       serve the site with live reload
  build     prerender the site into --out (default dist/site)
  preview   serve the built site
  i18n      list the pages each language has not translated, and the translations older than their original

  --root    the folder holding docs.config.ts (default: the current folder)
  --out     the output folder, relative to the root
  --port    the port of dev and preview
  --strict  i18n exits with 1 when it lists a page (default: 0, a warning)`;

async function main(argv: string[]): Promise<number> {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      root: { type: 'string', default: '.' },
      out: { type: 'string' },
      port: { type: 'string' },
      strict: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command] = positionals;
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  const port = values.port === undefined ? undefined : Number(values.port);
  if (port !== undefined && !Number.isInteger(port)) {
    console.error(`--port must be a number\n\n${USAGE}`);
    return 1;
  }

  switch (command) {
    case 'dev': {
      const server = await dev({ root: values.root, ...(port === undefined ? {} : { port }) });
      console.log(`nothing docs: ${server.url}`);
      return new Promise(() => {});
    }
    case 'build': {
      const started = performance.now();
      const result = await build({ root: values.root, ...(values.out === undefined ? {} : { out: values.out }) });
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      console.log(`nothing docs: ${result.routes.length} pages → ${result.outDir} (${seconds} s)`);
      for (const warning of result.warnings) console.warn(`warning: ${warning}`);
      return 0;
    }
    case 'i18n':
      return translations({ root: values.root, strict: values.strict });
    case 'preview': {
      const server = await preview({
        root: values.root,
        ...(values.out === undefined ? {} : { out: values.out }),
        ...(port === undefined ? {} : { port }),
      });
      server.printUrls();
      return new Promise(() => {});
    }
    default:
      console.error(command ? `Unknown command: ${command}\n\n${USAGE}` : USAGE);
      return 1;
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  },
);
