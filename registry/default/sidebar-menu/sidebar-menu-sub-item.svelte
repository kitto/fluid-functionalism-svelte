<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ d26eb157 (SidebarMenuSubItem) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		rowHeightClass,
		setMenuItemContext,
		useMenuRow,
		type SidebarMenuSubItemProps,
	} from './sidebar-menu.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: SidebarMenuSubItemProps = $props();

	const item = useMenuRow(true);
	setMenuItemContext(item);
	const size = useSize();

	function attach(node: HTMLLIElement) {
		ref = node;
		const detach = item.attachRow(node);
		return () => {
			detach();
			if (ref === node) ref = null;
		};
	}
</script>

<li
	{@attach attach}
	data-sidebar="menu-sub-item"
	class={cn('group/menu-sub-item relative', rowHeightClass(true, size.variant), className)}
	{...props}
>
	{@render children?.()}
</li>
