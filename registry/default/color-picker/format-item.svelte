<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (FormatItem) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Menu } from '@mattpilott/base-ui-svelte/menu';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useFormatMenuContext, type ColorFormat } from './color-picker.svelte.js';

	let {
		index,
		value,
		label,
		checked,
	}: {
		index: number;
		value: ColorFormat;
		label: string;
		checked: boolean;
	} = $props();

	let ref = $state<HTMLDivElement | null>(null);
	const menuCtx = useFormatMenuContext();
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	// data-fluid-hover-index (below) lets the popup's onFocus map a focused
	// row back to its index, so keyboard focus moves the same highlight.
	useRegisterFluidHoverItem(
		() => menuCtx?.registerItem,
		() => index,
		() => ref,
	);

	const isActive = $derived(menuCtx?.activeIndex === index);
</script>

<!-- Svelte: the primitive's props reach the row div through a render snippet. -->
{#snippet row({
	children: primitiveChildren,
	...primitiveProps
}: Record<string, unknown> & { children?: Snippet })}
	<div
		{...mergeProps(primitiveProps, {
			'data-fluid-hover-index': index,
			class: cn(
				'relative z-10 flex items-center cursor-pointer outline-none',
				compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
				sizeClasses.text,
				shape.item,
			),
		}) as HTMLAttributes<HTMLDivElement>}
		bind:this={ref}
	>
		{@render primitiveChildren?.()}
	</div>
{/snippet}

<!-- The invisible semibold copy reserves the widest width, so the label can
     move between normal and semibold (checked) without shifting the row.
     Color goes muted → foreground when hovered or checked, over 80ms. -->
<Menu.RadioItem {value} {label} closeOnClick render={row}>
	<span class="inline-grid">
		<span
			class="col-start-1 row-start-1 invisible"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{label}
		</span>
		<span
			class={cn(
				'col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80',
				isActive || checked ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={checked ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
	</span>
</Menu.RadioItem>
