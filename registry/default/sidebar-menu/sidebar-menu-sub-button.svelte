<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 6c7bfa59 (SidebarMenuSubButton) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { SlotElement } from '#lib/components/ui/sidebar-core/index.js';
	import MenuRowLabel from './menu-row-label.svelte';
	import {
		gutterStyle,
		useMenuItemContext,
		type SidebarMenuSubButtonProps,
	} from './sidebar-menu.svelte.js';

	let {
		isActive = false,
		size = 'md',
		icon: Icon,
		render,
		label,
		class: className,
		children,
		style,
		ref = $bindable(null),
		...props
	}: SidebarMenuSubButtonProps = $props();

	const item = useMenuItemContext();
	const shape = useShape();
	const sizeClasses = useSize();

	$effect(() => {
		item?.setActive(isActive);
		return () => item?.setActive(false);
	});

	function attachRef(node: HTMLElement) {
		ref = node;
		item?.setButtonEl(node);
		return () => {
			item?.setButtonEl(null);
			if (ref === node) ref = null;
		};
	}

	const lit = $derived(isActive || (item?.isHovered ?? false));
	const tabIdx = $derived(isActive ? 0 : -1);
</script>

{#snippet inner()}
	{#if Icon}
		<Icon
			size={sizeClasses.icon}
			strokeWidth={lit ? 2 : 1.5}
			class={cn(
				'shrink-0 transition-[color,stroke-width] duration-80',
				lit ? 'text-foreground' : 'text-muted-foreground',
			)}
		/>
	{/if}
	<!-- Sub-rows keep the parent rows' type size — only the row height
	     steps down. -->
	<MenuRowLabel
		{label}
		content={children}
		{lit}
		emphasized={isActive}
		textClass={size === 'sm' ? typeClass('body', 'compact') : sizeClasses.text}
	/>
{/snippet}

<SlotElement
	{render}
	defaultTag="a"
	elementRef={attachRef}
	props={{
		'data-sidebar': 'menu-sub-button',
		'data-size': size,
		'data-action-open': item?.actionOpen ? '' : undefined,
		'data-active': isActive ? 'true' : undefined,
		'aria-current': isActive ? 'page' : undefined,
		tabindex: tabIdx,
		class: cn(
			'relative z-10 flex w-full cursor-pointer select-none items-center gap-2 pl-2 text-left outline-none',
			'transition-[padding] duration-80 pr-[var(--row-gutter)] group-hover/menu-sub-item:pr-[var(--row-gutter-hover)] group-focus-within/menu-sub-item:pr-[var(--row-gutter-hover)] data-[action-open]:pr-[var(--row-gutter-hover)]',
			size === 'sm' ? 'h-6' : sizeClasses.variant === 'compact' ? 'h-6' : 'h-7',
			shape.item,
			className,
		),
		...props,
		style: gutterStyle(item, style),
	}}
	children={inner}
/>
