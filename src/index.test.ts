import * as docs from './index.ts';

describe('package entry', () => {
  test('exports the project list, their colours and the ink helper for site demos', () => {
    expect(docs.PROJECTS.length).toBeGreaterThan(0);
    expect(docs.PROJECT_ACCENTS.ui).toMatch(/^#[\da-f]{6}$/);
    expect(docs.readableOn('#ffffff')).toBe('#0b0c0e');
    expect(docs.contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });
});
