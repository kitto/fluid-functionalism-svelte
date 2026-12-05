// Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-workspace-header.tsx @ 033f95e7 (props)
import type { Snippet } from 'svelte';

export interface SidebarWorkspaceHeaderProps {
	/** Workspace or product name shown in the row. */
	name: string | Snippet;
	/** 20px mark for the leading slot — a letter tile (see WorkspaceTile), a
	 *  logo, an avatar. The header positions and cross-fades it; the mark owns
	 *  its own colors and rounding. */
	tile: Snippet;
	/** Dropdown content (MenuItem rows). Omit to render a non-interactive logo
	 *  lockup instead of a workspace switcher. */
	menu?: Snippet;
	/** Index of the checked menu row, forwarded to DropdownContent. */
	checkedIndex?: number;
}

export interface WorkspaceTileProps {
	children: Snippet | string;
	class?: string;
}
