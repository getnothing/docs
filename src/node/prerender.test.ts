import { entryAssets, type ManifestChunk } from './prerender.ts';

const manifest: Record<string, ManifestChunk> = {
  'entry.tsx': {
    file: 'assets/entry.js',
    isEntry: true,
    css: ['assets/entry.css'],
    imports: ['shared.ts'],
    dynamicImports: ['docs/_demo.tsx'],
  },
  'shared.ts': { file: 'assets/shared.js', css: ['assets/shared.css'] },
  'docs/_demo.tsx': {
    file: 'assets/demo.js',
    isDynamicEntry: true,
    css: ['assets/demo.css'],
    dynamicImports: ['docs/_lazy.tsx'],
  },
  'docs/_lazy.tsx': { file: 'assets/lazy.js', isDynamicEntry: true, css: ['assets/lazy.css'] },
};

describe('entryAssets', () => {
  test('links the styles of every chunk the pages may load, so prerendered pages paint styled', () => {
    expect(entryAssets(manifest, '/ui/').css).toEqual([
      '/ui/assets/entry.css',
      '/ui/assets/shared.css',
      '/ui/assets/demo.css',
      '/ui/assets/lazy.css',
    ]);
  });

  test('preloads only the static imports', () => {
    const assets = entryAssets(manifest, '/ui/');
    expect(assets.entry).toBe('/ui/assets/entry.js');
    expect(assets.preload).toEqual(['/ui/assets/shared.js']);
  });
});
