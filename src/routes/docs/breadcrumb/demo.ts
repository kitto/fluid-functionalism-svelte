// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/breadcrumb.tsx and app/docs/breadcrumb/page.tsx @ d26eb157 (shared demo bits)

export { BREADCRUMB_MENU_CLASS, hiddenLabel } from '#lib/docs/playgrounds/breadcrumb.js';

// The demos are links, but a click must not navigate or jump the page to
// the top (href="#"), so every live crumb swallows it.
export const stay = (e: MouseEvent) => e.preventDefault();

export const SECTIONS = ['Components', 'Systems', 'Blocks'];
export const HIDDEN = ['Documentation', 'Building blocks', 'Navigation'];
export const TRAIL = ['Home', 'Documentation', 'Building blocks', 'Navigation', 'Components'];
export const OVERFLOW_STEPS = ['Home', 'Projects', 'Website', 'Design', 'Drafts'];
