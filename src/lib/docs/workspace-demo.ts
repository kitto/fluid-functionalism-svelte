// Ported from mickadesign/fluid-functionalism lib/docs/workspace-demo.tsx @ 6c7bfa59
// Svelte: WorkspaceMenuItems is workspace-menu-items.svelte; this file keeps the letter-tile
// icons, which are component functions that draw LetterTile with the icon slot's props.
import type { IconComponent } from '#lib/icon-context/index.js';
import LetterTile from './letter-tile.svelte';

// The menu geometry now lives with the sidebar blocks — one string for the
// doc demos, the playground, and the installable registry payloads alike.
export { SIDEBAR_MENU_GRID, SIDEBAR_MENU_POPUP } from '#lib/sidebar-menu-grid.js';

export function letterTile(letter: string, colorClasses: string): IconComponent {
	return function LetterTileIcon(internals, props) {
		return LetterTile(internals, {
			letter,
			colorClasses,
			get size() {
				return props.size;
			},
			get class() {
				return props.class;
			},
		});
	};
}
