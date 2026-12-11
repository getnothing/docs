import type { ComponentType } from 'react';

import type { TocItem } from '../config/types.ts';

/** What a route's lazy import resolves to: MDX module, generated page module or the empty module. */
export interface PageModule {
  // oxlint-disable-next-line typescript/no-explicit-any -- MDX modules and generated pages take different props
  default: ComponentType<any>;
  toc?: TocItem[];
}

export type Routes = Record<string, () => Promise<PageModule>>;

/** Icons named by `home.features[].icon`, resolved at build time (`virtual:nothing-docs/icons`). */
export type FeatureIcons = Record<string, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>>;
