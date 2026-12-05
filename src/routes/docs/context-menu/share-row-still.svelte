<!-- Ported from mickadesign/fluid-functionalism app/docs/context-menu/page.tsx @ 033f95e7 (ShareRowStill) -->
<script lang="ts">
	/** The Share row as the open menu draws it: a MenuItem with its chevron. */
	import { Share } from '@lucide/svelte';
	import {
		MenuItem,
		setDropdownContext,
		useDropdown,
		type MenuItemRenderOptions,
	} from '#lib/components/ui/menu-item/index.js';
	import { SubmenuChevron } from '#lib/components/ui/dropdown-sub/index.js';

	const parent = useDropdown();
	// Svelte: the parent's fields are read through getters, so the row follows the panel as
	// React's spread of a fresh context value does.
	setDropdownContext({
		registerItem: (...args) => parent.registerItem(...args),
		get activeStore() {
			return parent.activeStore;
		},
		get checkedIndex() {
			return parent.checkedIndex;
		},
		get multiple() {
			return parent.multiple;
		},
		get checkedIndices() {
			return parent.checkedIndices;
		},
		get inMenu() {
			return parent.inMenu;
		},
		get onSubmenuOpenChange() {
			return parent.onSubmenuOpenChange;
		},
		renderMenuItem,
	});
</script>

{#snippet renderMenuItem({ element, children }: MenuItemRenderOptions)}
	{#snippet withChevron()}
		{@render children()}
		<SubmenuChevron lit={false} />
	{/snippet}
	{@render element({ children: withChevron })}
{/snippet}

<MenuItem index={3} icon={Share} label="Share" />
