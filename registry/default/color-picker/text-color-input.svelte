<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (TextColorInput) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import type { ColorInputProps } from './color-picker.svelte.js';

	let {
		value,
		onCommit,
		ariaLabel,
		width,
		class: className,
		inputClassName,
		align = 'left',
		prefix,
		inputMode = 'text',
		nudgeStep,
		nudgeShiftStep,
		hasPercent = false,
		decimals,
		min,
		max,
		wrap = false,
		ref = $bindable(null),
	}: Omit<ColorInputProps, 'scrubbable'> = $props();

	// Typing edits a local draft that commits on blur (Enter blurs). While
	// the field has focus, outside value changes leave the draft alone, so a
	// re-render never overwrites text mid-edit.
	let draft = $state(untrack(() => value));
	let interactingRef = false;
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	$effect.pre(() => {
		const next = value;
		untrack(() => {
			if (!interactingRef) draft = next;
		});
	});

	const formatNumber = (n: number) =>
		decimals != null ? n.toFixed(decimals) : String(Math.round(n));

	// Unlike ScrubColorInput, the wrap here also maps max itself to min
	// (360 → 0); harmless for hue, where both are the same angle.
	const commitNumber = (n: number) => {
		let bounded = n;
		if (wrap && min != null && max != null) {
			const range = max - min;
			bounded = ((((bounded - min) % range) + range) % range) + min;
		} else {
			if (min != null) bounded = Math.max(min, bounded);
			if (max != null) bounded = Math.min(max, bounded);
		}
		const formatted = formatNumber(bounded);
		const withSuffix = hasPercent ? `${formatted}%` : formatted;
		draft = withSuffix;
		onCommit(withSuffix);
	};

	// Arrow nudges only apply when the field declares a step. The hex field
	// declares none, so there the arrows keep moving the caret.
	const nudge = (direction: 1 | -1, shift: boolean) => {
		const baseStep = shift ? (nudgeShiftStep ?? 10) : (nudgeStep ?? 1);
		const cur = parseFloat(draft.replace('%', ''));
		if (Number.isNaN(cur)) return;
		commitNumber(cur + direction * baseStep);
	};
</script>

<!-- The inset halves on touch screens, as on the channel fields: an
     8-digit hex in 16px digits needs the room. -->
<div
	class={cn(
		'flex items-center px-2 pointer-coarse:px-1 bg-transparent hover:bg-hover active:bg-active transition-colors duration-80 focus-within:ring-1 focus-within:ring-[color:var(--focus-ring,#6B97FF)] select-none',
		sizeClasses.control,
		shape.input,
		className,
	)}
	style:width
>
	{#if prefix}
		<span
			class={cn(
				'text-muted-foreground mr-1 select-none',
				typeClass('caption', compact ? 'compact' : 'default'),
			)}
		>
			{#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}
		</span>
	{/if}
	<!-- Focus selects everything, so typing replaces the old value. -->
	<input
		bind:this={ref}
		value={draft}
		oninput={(e) => (draft = e.currentTarget.value)}
		onfocus={(e) => {
			interactingRef = true;
			e.currentTarget.select();
		}}
		onblur={() => {
			interactingRef = false;
			if (draft !== value) {
				const numeric = parseFloat(draft.replace('%', ''));
				if (!Number.isNaN(numeric) && (min != null || max != null)) {
					commitNumber(numeric);
				} else {
					onCommit(draft);
				}
			} else draft = value;
		}}
		onkeydown={(e) => {
			if (e.key === 'Enter') {
				e.currentTarget.blur();
			} else if (e.key === 'Escape') {
				draft = value;
				e.currentTarget.blur();
			} else if (
				(nudgeStep != null || nudgeShiftStep != null) &&
				(e.key === 'ArrowUp' || e.key === 'ArrowDown')
			) {
				e.preventDefault();
				nudge(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
			}
		}}
		inputmode={inputMode}
		aria-label={ariaLabel}
		class={cn(
			'flex-1 min-w-0 bg-transparent text-foreground outline-none tabular-nums',
			sizeClasses.field,
			align === 'center' && 'text-center',
			align === 'right' && 'text-right',
			inputClassName,
		)}
		style:font-variation-settings={fontWeights.normal}
	/>
</div>
