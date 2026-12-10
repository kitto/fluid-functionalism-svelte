<!-- Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ d26eb157 (TimeRow) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import {
		useRegisterFluidHoverItem,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		id,
		index,
		registerItem,
		label,
		widest,
		duration,
		selected,
		active,
		compact,
		onPick,
	}: {
		id: string;
		index: number;
		registerItem: UseFluidHoverReturn['registerItem'];
		label: string;
		/** The list's widest labels, laid out invisibly to fix the time's width. */
		widest: string[];
		duration?: string;
		selected: boolean;
		active: boolean;
		compact: boolean;
		onPick: () => void;
	} = $props();

	let ref = $state<HTMLDivElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
	const sizeClasses = useSize();
	const shape = usePopupShape();
</script>

<!-- Rows never take focus: the time field keeps it and walks them with aria-activedescendant. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
<div
	bind:this={ref}
	{id}
	role="option"
	aria-selected={selected}
	data-fluid-hover-index={index}
	class={cn(
		// The duration hugs the time: start-aligned, a small gap.
		'relative z-10 flex shrink-0 cursor-pointer items-center gap-1.5 tabular-nums',
		shape.bg,
		sizeClasses.control,
		sizeClasses.itemPx,
		typeClass('body', compact ? 'compact' : 'default'),
		'transition-[color] duration-80',
		selected || active ? 'text-foreground' : 'text-muted-foreground',
	)}
	onclick={onPick}
>
	<span class="inline-grid">
		<!-- Trimmed like the visible label, so both boxes match and the time
		     shares a baseline with the duration. -->
		<span
			aria-hidden="true"
			class="invisible col-start-1 row-start-1 [text-box:trim-both_cap_alphabetic]"
			style={`font-variation-settings: ${fontWeights.semibold}`}
		>
			{label}
		</span>
		{#each widest as w (w)}
			<span
				aria-hidden="true"
				class="invisible col-start-1 row-start-1 [text-box:trim-both_cap_alphabetic]"
				style={`font-variation-settings: ${fontWeights.semibold}`}
			>
				{w}
			</span>
		{/each}
		<span
			class="col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]"
			style={`font-variation-settings: ${selected ? fontWeights.semibold : fontWeights.normal}`}
		>
			{label}
		</span>
	</span>
	<!-- A description, a step quieter than the time it follows. -->
	{#if duration}
		<span class="text-muted-foreground opacity-60 [text-box:trim-both_cap_alphabetic]">
			{duration}
		</span>
	{/if}
</div>
