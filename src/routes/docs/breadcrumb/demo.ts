// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/breadcrumb.tsx and app/docs/breadcrumb/page.tsx @ 6c7bfa59 (shared demo bits)

export const BREADCRUMB_MENU_CLASS =
	'w-max min-w-[max(8rem,var(--radix-dropdown-menu-trigger-width,var(--anchor-width,0px)))]';

export const hiddenLabel = (n: number) => `${n} hidden ${n === 1 ? 'step' : 'steps'}`;

// The demos are links, but a click must not navigate or jump the page to
// the top (href="#"), so every live crumb swallows it.
export const stay = (e: MouseEvent) => e.preventDefault();

export const SECTIONS = ['Components', 'Systems', 'Blocks'];
export const HIDDEN = ['Documentation', 'Building blocks', 'Navigation'];
export const TRAIL = ['Home', 'Documentation', 'Building blocks', 'Navigation', 'Components'];
export const OVERFLOW_STEPS = ['Home', 'Projects', 'Website', 'Design', 'Drafts'];
