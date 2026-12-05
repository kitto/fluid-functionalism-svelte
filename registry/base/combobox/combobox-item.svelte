<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 6c7bfa59 (ComboboxItem) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { animate } from 'motion';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { motion } from '#lib/motion/index.js';
	import {
		useFluidHoverSelect,
		useRegisterFluidHoverItem,
	} from '#lib/hooks/use-fluid-hover.svelte.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		useComboboxContentContext,
		useComboboxContext,
		useComboboxItemIndex,
		type ComboboxItemProps,
	} from './combobox.js';

	let {
		class: className,
		children,
		icon: Icon,
		value,
		disabled = false,
		ref = $bindable(null),
		...props
	}: ComboboxItemProps = $props();

	// Svelte: no memo; rows read their own lit state from the fluid hover store,
	// and only what a row reads re-runs.
	const comboboxCtx = useComboboxContext();
	const contentCtx = useComboboxContentContext();
	const indexOf = useComboboxItemIndex();
	const index = $derived(indexOf());
	let internalRef = $state<HTMLElement | null>(null);
	const shape = usePopupShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	// Register with fluid hover. Depends on the (stable) registerItem
	// rather than the content context, which is rebuilt on every activeIndex
	// change.
	useRegisterFluidHoverItem(
		() => contentCtx?.registerItem,
		() => index,
		() => internalRef,
	);

	const isActive = $derived(useFluidHoverSelect(contentCtx?.activeStore, (i) => i === index)());
	const isChecked = $derived(comboboxCtx.values.includes(value));
	// Base UI matches rows to `items` by value, so the row hands back the
	// item it was rendered from.
	const item = $derived(comboboxCtx.itemsByValue.get(value) ?? value);

	function mergeRef(node: HTMLElement) {
		internalRef = node;
		ref = node;
		return () => {
			if (internalRef === node) internalRef = null;
			if (ref === node) ref = null;
		};
	}

	// initial={false}: a row checked at mount shows the finished
	// check instead of drawing it, so default selections don't
	// animate on page load.
	// Svelte: the svg's own `{#if}` plays the exit, and a check present at mount skips its draw.
	let mounted = false;
	$effect(() => {
		mounted = true;
	});
	const drawCheck = () => (mounted ? { pathLength: 0 } : (false as const));
	function undrawCheck(node: Element) {
		const path = node.querySelector('path');
		if (path) animate(path, { pathLength: 0 }, { duration: 0.04, ease: 'easeIn' });
		return { duration: 40 };
	}

	type ElementProps = { children?: Snippet } & Record<string, unknown>;
</script>

<!-- Svelte: the primitive's props reach the div through the render snippet, merged under the
     row's own, as Base UI merges a render element's props. -->
{#snippet row({ children: primitiveChildren, ...primitiveProps }: ElementProps)}
	<div
		{...mergeProps(primitiveProps, {
			'data-fluid-hover-index': index,
			'data-value': value,
			class: cn(
				// Fixed height so the text-box trim on the label doesn't
				// shrink the row; shrink-0 because the list is a max-height
				// flex column.
				`relative z-10 flex ${sizeClasses.control} shrink-0 items-center ${sizeClasses.gap} ${shape.item} ${sizeClasses.itemPx} ${sizeClasses.text} cursor-pointer outline-none select-none`,
				'transition-[color] duration-80',
				isActive || isChecked ? 'text-foreground' : 'text-muted-foreground',
				disabled && 'opacity-50 pointer-events-none',
				className,
			),
			...props,
		}) as HTMLAttributes<HTMLDivElement>}
		{@attach mergeRef}
	>
		{@render primitiveChildren?.()}
	</div>
{/snippet}

<ComboboxPrimitive.Item value={item} {index} {disabled} render={row}>
	{#if Icon}
		<Icon
			size={sizeClasses.icon}
			strokeWidth={isActive || isChecked ? 2 : 1.5}
			class="shrink-0 transition-[color,stroke-width] duration-80"
		/>
	{/if}

	<!-- py-1/-my-1 keeps truncate's overflow:hidden from clipping
	     ascenders/descenders outside the trimmed box. -->
	<span class="flex-1 min-w-0 truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1">
		{@render children?.()}
	</span>

	<!-- Always-rendered fixed slot so the check appearing/disappearing
	     never changes the row's intrinsic width. -->
	<span aria-hidden="true" class={cn('shrink-0', compact ? 'w-3.5 h-3.5' : 'w-4 h-4')}>
		{#if isChecked}
			<svg
				width={sizeClasses.icon}
				height={sizeClasses.icon}
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width={2}
				stroke-linecap="round"
				stroke-linejoin="round"
				class="text-foreground"
				out:undrawCheck
			>
				<path
					d="M4 12L9 17L20 6"
					{@attach motion(() => ({
						initial: drawCheck(),
						animate: { pathLength: 1, transition: { duration: 0.08, ease: 'easeOut' } },
					}))}
				/>
			</svg>
		{/if}
	</span>
</ComboboxPrimitive.Item>
