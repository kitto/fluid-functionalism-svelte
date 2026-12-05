<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 033f95e7 (SelectItem) -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { animate } from 'motion';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Select as SelectPrimitive } from '@mattpilott/base-ui-svelte/select';
	import { cn } from '#lib/utils.js';
	import { motion } from '#lib/motion/index.js';
	import {
		useFluidHoverSelect,
		useRegisterFluidHoverItem,
	} from '#lib/hooks/use-fluid-hover.svelte.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		useSelectCollector,
		useSelectContentContext,
		useSelectContext,
		type SelectItemProps,
	} from './select.js';

	let {
		class: className,
		children,
		icon: Icon,
		value,
		index,
		disabled = false,
		ref = $bindable(null),
		...props
	}: SelectItemProps = $props();

	// Svelte: in SelectContent's collecting pass the item only hands its value and label to the
	// Select, and draws nothing (see SelectCollector in select.ts).
	type ElementProps = { children?: Snippet } & Record<string, unknown>;

	const collector = useSelectCollector();
	if (collector) {
		const remove = untrack(() =>
			collector.add({
				get value() {
					return value;
				},
				get label() {
					return children;
				},
			}),
		);
		$effect(() => () => remove());
	}

	const selectCtx = useSelectContext();
	const contentCtx = useSelectContentContext();
	let internalRef = $state<HTMLElement | null>(null);
	const shape = usePopupShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	// Register with fluid hover. Depends on the (stable) registerItem
	// rather than the content context, which is rebuilt on every activeIndex
	// change: keying the effect to the whole context re-ran it per mousemove,
	// unregistering and re-registering every row and so keeping the hook's
	// measurement permanently unsettled while the pointer moved.
	useRegisterFluidHoverItem(
		() => (collector ? undefined : contentCtx?.registerItem),
		() => index,
		() => internalRef,
	);

	const isActive = $derived(useFluidHoverSelect(contentCtx?.activeStore, (i) => i === index)());
	const isChecked = $derived(selectCtx.value === value);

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
</script>

<!-- Svelte: the primitive's props reach the div through the render snippet, merged under the
     row's own, as Base UI merges a render element's props. -->
{#snippet row({ children: primitiveChildren, ...primitiveProps }: ElementProps)}
	<div
		{...mergeProps(primitiveProps, {
			'data-fluid-hover-index': index,
			'data-value': value,
			class: cn(
				// Fixed height (was py-2 around a 19.5px line box ≈ 35.5px) so
				// the text-box trim on the item text doesn't shrink the row.
				// shrink-0: the popup is a max-height flex column, so without it
				// a long list compresses rows to fit instead of scrolling.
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

<!-- py-1/-my-1 keeps truncate's overflow:hidden from clipping
     ascenders/descenders outside the trimmed box. -->
{#snippet text({ children: textChildren, ...textProps }: ElementProps)}
	<span
		{...mergeProps(textProps, {
			class: 'flex-1 min-w-0 truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1',
		}) as HTMLAttributes<HTMLSpanElement>}
	>
		{@render textChildren?.()}
	</span>
{/snippet}

{#if !collector}
	<SelectPrimitive.Item {value} {disabled} render={row}>
		{#if Icon}
			<Icon
				size={sizeClasses.icon}
				strokeWidth={isActive || isChecked ? 2 : 1.5}
				class="shrink-0 transition-[color,stroke-width] duration-80"
			/>
		{/if}

		<SelectPrimitive.ItemText render={text}>
			{@render children()}
		</SelectPrimitive.ItemText>

		<!-- Always-rendered fixed slot so the check appearing/disappearing
		     never changes the row's intrinsic width — without it the whole
		     popup resizes when a selection lands. -->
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
	</SelectPrimitive.Item>
{/if}
