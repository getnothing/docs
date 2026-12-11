export const MODE_KEY = 'nd-mode';
export const MODES = ['system', 'light', 'dark'] as const;
export type Mode = (typeof MODES)[number];

/**
 * Inline `<script>` body run in `<head>` before the first paint: applies the saved colour mode so a dark page never
 * flashes light. Plain ES5, no dependency; blocked storage leaves the system mode.
 */
export const themeScript = `(function(){var m='system';try{var s=localStorage.getItem('${MODE_KEY}');if(s==='light'||s==='dark')m=s}catch(e){}document.documentElement.setAttribute('data-nt-mode',m)})();`;
