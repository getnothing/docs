// @vitest-environment jsdom
import { render } from '@testing-library/react';
import type { ComponentType, ComponentProps } from 'react';

import { mdxComponents } from './mdx-components.tsx';

describe('mdxComponents', () => {
  test('images load lazily and decode asynchronously, keeping their own attributes', () => {
    const Img = mdxComponents.img as ComponentType<ComponentProps<'img'>>;
    const { container } = render(<Img src="/a.png" alt="A chart" width={640} height={360} />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('decoding', 'async');
    expect(img).toHaveAttribute('alt', 'A chart');
    expect(img).toHaveAttribute('width', '640');
  });
});
