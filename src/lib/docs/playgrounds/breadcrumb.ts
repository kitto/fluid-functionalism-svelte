// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/breadcrumb.tsx @ 033f95e7 (BREADCRUMB_MENU_CLASS, hiddenLabel)
// Svelte: EllipsisMenu is ellipsis-menu.svelte beside this file, shared by the doc page and the
// home tile.

export const BREADCRUMB_MENU_CLASS =
	'w-max min-w-[max(8rem,var(--radix-dropdown-menu-trigger-width,var(--anchor-width,0px)))]';

export const hiddenLabel = (n: number) => `${n} hidden ${n === 1 ? 'step' : 'steps'}`;
