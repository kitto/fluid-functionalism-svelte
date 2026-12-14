// Ported from mickadesign/fluid-functionalism registry/base/sidebar.tsx @ d26eb157 (props)
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type {
	SidebarCollapsible,
	SidebarSide,
	SidebarVariant,
} from '#lib/components/ui/sidebar-core/index.js';

export interface SidebarSheetProps {
	side: SidebarSide;
	open: boolean;
	onClose: () => void;
	children?: Snippet;
}

export interface SidebarProps extends HTMLAttributes<HTMLDivElement> {
	side?: SidebarSide;
	variant?: SidebarVariant;
	/** `"icon"` collapse is intentionally not supported — offcanvas or none. */
	collapsible?: SidebarCollapsible;
	/** The `sidebar` variant's inner-edge border. Default true. */
	bordered?: boolean;
	/** Pin the rail's tooltip open (`true`) or closed (`false`); `undefined`
	 *  leaves it on hover. Dragging always hides it. */
	railTooltipOpen?: boolean;
	/** Render the built-in resize/collapse rail. Default true. */
	rail?: boolean;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export interface SidebarContentProps extends HTMLAttributes<HTMLDivElement> {
	viewportClassName?: string;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}
