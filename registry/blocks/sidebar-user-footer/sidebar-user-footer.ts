// Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-user-footer.tsx @ 6c7bfa59 (props)
import type { Snippet } from 'svelte';

export interface SidebarUserFooterProps {
	/** Display name shown in the row. */
	name: string | Snippet;
	/** 20px avatar — e.g. <img class="size-5 rounded-full outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" …/>. The row
	 *  positions it on the leading icon axis; the element owns its look. */
	avatar: Snippet;
	/** Dropdown content (MenuItem rows). */
	menu: Snippet;
	/** Extra classes for the wrapping SidebarMenu — pass "min-w-0 flex-1" when
	 *  the row shares a horizontal footer line with icon buttons. */
	class?: string;
}
