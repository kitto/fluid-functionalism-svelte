// Ported from mickadesign/fluid-functionalism registry/base/tabs.tsx @ 6c7bfa59
// Svelte: one component per file in this folder; this file keeps the types and the tabs context.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';

export interface TabsContextValue {
	/** `owner`, on an unregister: the element that registered, so a slot another tab now holds stays. */
	registerTab: (index: number, element: HTMLElement | null, owner?: HTMLElement | null) => void;
	readonly hoveredIndex: number | null;
	readonly selectedIndex: number;
	readonly idPrefix: string | undefined;
	readonly activeLabel: boolean;
}

const TabsContext = Symbol('TabsContext');

export const setTabsContext = (value: TabsContextValue) => setContext(TabsContext, value);

export function useTabs() {
	const ctx = getContext<TabsContextValue | undefined>(TabsContext);
	if (!ctx) throw new Error('useTabs must be used within a Tabs');
	return ctx;
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onselect'> {
	children: Snippet;
	selectedIndex: number;
	onSelect: (index: number) => void;
	idPrefix?: string;
	/** When true, only the selected tab shows its text label. Requires icons on tabs. */
	activeLabel?: boolean;
	/** Pins the tabs to one step of the size ladder (default 36px, compact
	 *  28px — see /docs/sizes). Omitted, they follow the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

export interface TabsItemProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'children'> {
	icon?: IconComponent;
	label: string;
	index: number;
	ref?: HTMLButtonElement | null;
}

export interface TabsPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	index: number;
	selectedIndex: number;
	idPrefix: string;
	children?: Snippet;
	ref?: HTMLDivElement | null;
}
