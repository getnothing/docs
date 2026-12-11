import { remarkImages } from './images.ts';
import { compileProgram } from './test-utils.tsx';

describe('remarkImages', () => {
  test('turns relative images into imports', async () => {
    const code = await compileProgram('![A shot](./shot.png)\n', { remarkPlugins: [remarkImages] });
    expect(code).toMatch(/import \w+ from "\.\/shot\.png"/);
    expect(code).toContain('"A shot"');
  });

  test('works in plain Markdown', async () => {
    const code = await compileProgram('![A shot](shot.png)\n', {
      remarkPlugins: [remarkImages],
      path: '/repo/docs/a.md',
    });
    expect(code).toMatch(/import \w+ from "\.\/shot\.png"/);
  });

  test('leaves external images alone and puts root-relative ones under the base', async () => {
    const code = await compileProgram('![a](https://x.dev/a.png) ![b](/b.png)\n', {
      remarkPlugins: [[remarkImages, { base: '/docs/' }]],
    });
    expect(code).not.toMatch(/import __nd_image/);
    expect(code).toContain('https://x.dev/a.png');
    expect(code).toContain('"/docs/b.png"');
  });
});
