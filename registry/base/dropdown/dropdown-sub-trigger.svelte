<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 6c7bfa59 (DropdownSubTrigger) -->
<script lang="ts">
	import { Menu } from '@mattpilott/base-ui-svelte/menu';
	import {
		MenuItem,
		setDropdownContext,
		useDropdown,
		type MenuItemRenderOptions,
	} from '#lib/components/ui/menu-item/index.js';
	import { useFluidHoverSelect } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useReportSubmenu,
		SubmenuChevron,
		type DropdownSubTriggerProps,
	} from '#lib/components/ui/dropdown-sub/index.js';
	import { useDropdownMenuContext } from './dropdown.js';

	let { index, ref = $bindable(null), ...props }: DropdownSubTriggerProps = $props();

	const parent = useDropdown();
	const menu = useDropdownMenuContext();
	useReportSubmenu(
		() => parent.onSubmenuOpenChange,
		() => index,
		() => menu.open,
	);
	const lit = $derived(useFluidHoverSelect(parent.activeStore, (i) => i === index)());

	// The row renders through the parent's MenuItem, wrapped in the submenu
	// trigger primitive instead of a plain item.
	// Svelte: the parent's context, read through, with this snippet in place of its own.
	setDropdownContext({
		get registerItem() {
			return parent.registerItem;
		},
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

{#snippet renderMenuItem({
	disabled,
	label,
	onActivate,
	element,
	children: rowContent,
}: MenuItemRenderOptions)}
	<Menu.SubmenuTrigger {disabled} {label} onclick={onActivate} render={element}>
		{@render rowContent()}
		<SubmenuChevron {lit} />
	</Menu.SubmenuTrigger>
{/snippet}

<MenuItem bind:ref {index} {...props} />
