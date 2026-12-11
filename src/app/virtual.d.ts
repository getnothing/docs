declare module 'virtual:nothing-docs/site' {
  const site: import('./site-data.ts').SiteData;
  export default site;
}

declare module 'virtual:nothing-docs/routes' {
  export const routes: import('./page-module.ts').Routes;
}

declare module 'virtual:nothing-docs/styles' {}

declare module 'virtual:nothing-docs/icons' {
  export const icons: import('./page-module.ts').FeatureIcons;
}
