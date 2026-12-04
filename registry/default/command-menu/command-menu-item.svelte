<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenuItem) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { IconComponent } from '#lib/icon-context/index.js';

	export interface CommandMenuItemProps extends Omit<
		HTMLAttributes<HTMLDivElement>,
		'onselect' | 'children'
	> {
		value: string;
		label?: string;
		description?: string;
		icon?: IconComponent;
		shortcut?: string;
		disabled?: boolean;
		onSelect?: () => void;
		children?: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useCommandMenu,
		useCommandMenuIndex,
		type CommandMenuItemData,
	} from './command-menu.svelte.js';
	import CommandMenuShortcut from './command-menu-shortcut.svelte';

	// ---------------------------------------------------------------------------
	// CommandMenuItem — one row. Reads its data from the root by `value`; any
	// prop set here overrides it.
	// ---------------------------------------------------------------------------

	let {
		value,
		label,
		description,
		icon,
		shortcut,
		disabled,
		onSelect,
		class: className,
		onclick: onClick,
		children,
		ref = $bindable(null),
		...props
	}: CommandMenuItemProps = $props();

	const listShape = usePopupShape();
	const ctx = useCommandMenu();
	const index = useCommandMenuIndex();
	let internalRef = $state<HTMLDivElement | null>(null);
	const sizeClasses = useSize();
	// One boolean per row: a highlight change updates the row it left and
	// the row it reached, and no other.
	const isActive = $derived(ctx.activeIndex === index());

	const item: CommandMenuItemData = $derived({
		...(ctx.itemsByValue.get(value) ?? { value, label: value }),
		...(label !== undefined && { label }),
		...(description !== undefined && { description }),
		...(icon !== undefined && { icon }),
		...(shortcut !== undefined && { shortcut }),
		...(disabled !== undefined && { disabled }),
		...(onSelect !== undefined && { onSelect }),
	});
	const Icon = $derived(item.icon);

	useRegisterFluidHoverItem(
		() => ctx.registerItem,
		index,
		() => internalRef,
	);

	const bindRow = (node: HTMLDivElement) => {
		internalRef = node;
		ref = node;
		return () => {
			if (internalRef === node) internalRef = null;
			if (ref === node) ref = null;
		};
	};
</script>

<!-- Fixed height so the text-box trim on the label doesn't shrink
     the row; shrink-0 because the list is a flex column. -->
<div
	{@attach bindRow}
	id={`${ctx.listId}-${index()}`}
	role="option"
	aria-selected={isActive}
	aria-disabled={item.disabled || undefined}
	data-fluid-hover-index={index()}
	data-value={value}
	data-slot="command-menu-item"
	onclick={(e) => {
		onClick?.(e);
		if (!e.defaultPrevented) ctx.select(item);
	}}
	class={cn(
		'relative z-10 flex shrink-0 items-center cursor-pointer select-none outline-none',
		sizeClasses.control,
		sizeClasses.gap,
		sizeClasses.itemPx,
		sizeClasses.text,
		listShape.item,
		'transition-[color] duration-80',
		item.destructive
			? isActive
				? 'text-destructive'
				: 'text-destructive/80'
			: isActive
				? 'text-foreground'
				: 'text-muted-foreground',
		item.disabled && 'opacity-50 pointer-events-none',
		className,
	)}
	{...props}
>
	{#if Icon}<Icon
			size={sizeClasses.icon}
			strokeWidth={isActive ? 2 : 1.5}
			class="shrink-0 transition-[color,stroke-width] duration-80"
		/>{/if}{#if children}{@render children()}{:else}<!-- py-1/-my-1 keeps truncate's overflow:hidden from clipping
		     ascenders and descenders outside the trimmed box. --><span
			class="flex min-w-0 flex-1 items-baseline gap-2"
			><span class="truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1">{item.label}</span
			><!-- The description shares the label's size, muted on both
			     states of the row. -->{#if item.description}<span
					class="min-w-0 truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1 text-muted-foreground"
					>{item.description}</span
				>{/if}</span
		>{/if}{#if item.shortcut}<CommandMenuShortcut keys={item.shortcut} />{/if}
</div>
