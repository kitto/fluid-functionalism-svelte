// Ported from mickadesign/fluid-functionalism app/components/site-command-menu.tsx @ 033f95e7 (SiteCommandMenuContext)
// Svelte: the provider is SidebarLayout's own state; this file keeps the context.
import { getContext, setContext } from 'svelte';

export interface SiteCommandMenuContextValue {
	readonly open: boolean;
	setOpen: (open: boolean) => void;
}

const SiteCommandMenuContext = Symbol('SiteCommandMenuContext');

export function setSiteCommandMenuContext(value: SiteCommandMenuContextValue) {
	setContext(SiteCommandMenuContext, value);
}

export function useSiteCommandMenu(): SiteCommandMenuContextValue {
	const ctx = getContext<SiteCommandMenuContextValue | undefined>(SiteCommandMenuContext);
	if (!ctx) throw new Error('useSiteCommandMenu must be used within SiteCommandMenuProvider');
	return ctx;
}
