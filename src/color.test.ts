import { contrastRatio, readableOn } from './color.ts';

describe('readableOn', () => {
  test('picks the ink that contrasts most with a colour', () => {
    expect(readableOn('#2f4bd8')).toBe('#ffffff');
    expect(readableOn('#f5c518')).toBe('#0b0c0e');
    expect(readableOn('#ff6a1a')).toBe('#0b0c0e');
    expect(readableOn('#111214')).toBe('#ffffff');
  });

  test('accepts three-digit hex and falls back to white for anything it cannot read', () => {
    expect(readableOn('#fff')).toBe('#0b0c0e');
    expect(readableOn('oklch(60% 0.2 250)')).toBe('#ffffff');
  });
});

describe('contrastRatio', () => {
  test('follows WCAG relative luminance', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
});
