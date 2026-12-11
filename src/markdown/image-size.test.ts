import { faviconSvg } from '../node/brand.ts';
import { svgToPng } from '../node/og-image.ts';
import { imageSize } from './image-size.ts';

describe('imageSize', () => {
  test('reads a PNG', () => {
    expect(imageSize(svgToPng(faviconSvg('#2f4bd8'), 48))).toEqual({ width: 48, height: 48 });
  });

  test('reads a GIF', () => {
    const gif = Buffer.from('474946383961' + '0a00' + '0500', 'hex');
    expect(imageSize(gif)).toEqual({ width: 10, height: 5 });
  });

  test('reads a JPEG start-of-frame', () => {
    const jpeg = Buffer.from(
      'ffd8' +
        'ffe00010' +
        '4a46494600010100000100010000' +
        'ffc00011' +
        '08' +
        '0020' +
        '0040' +
        '03' +
        '00'.repeat(9),
      'hex',
    );
    expect(imageSize(jpeg)).toEqual({ width: 64, height: 32 });
  });

  test('reads a lossless WebP', () => {
    const header = Buffer.alloc(30);
    header.write('RIFF', 0, 'latin1');
    header.write('WEBPVP8L', 8, 'latin1');
    header.writeUInt8(0x2f, 20);
    header.writeUInt32LE((99 & 0x3fff) | ((49 & 0x3fff) << 14), 21);
    expect(imageSize(header)).toEqual({ width: 100, height: 50 });
  });

  test('reads an SVG from its width and height, else its viewBox', () => {
    expect(imageSize(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40px">'))).toEqual({
      width: 120,
      height: 40,
    });
    expect(imageSize(Buffer.from('<?xml version="1.0"?><svg viewBox="0 0 400 300"></svg>'))).toEqual({
      width: 400,
      height: 300,
    });
  });

  test('is null for anything else', () => {
    expect(imageSize(Buffer.from('hello'))).toBeNull();
  });
});
