<!-- Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ 6c7bfa59 (ValueDisplay, internal) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fieldTouchClass } from '#lib/size-context/index.js';
	import { nearestStepIndex } from './slider.js';

	interface ValueDisplayProps {
		values: number[];
		editingIndex: number | null;
		onStartEdit: (index: number) => void;
		onCommitEdit: (index: number, v: number) => void;
		onCancelEdit: () => void;
		min: number;
		max: number;
		step: number;
		stepValues: number[] | null;
		formatValue: (v: number) => string;
		label?: string;
		isRange: boolean;
		isInteracting: boolean;
	}

	// The compact engine's value label, click-to-edit: clicking a number swaps in
	// a number input, focused and selected so typing replaces it. Enter or blur
	// commits, Escape cancels. It is a pointer shortcut; keyboard users change the
	// value with arrow keys on the hidden slider.
	let {
		values,
		editingIndex,
		onStartEdit,
		onCommitEdit,
		onCancelEdit,
		min,
		max,
		step,
		stepValues,
		formatValue,
		label,
		isRange,
		isInteracting,
	}: ValueDisplayProps = $props();

	const shape = useShape();
	let inputValue = $state('');
	let inputRef = $state<HTMLInputElement | null>(null);

	// Seed the draft with the raw number, not formatValue's output, so a
	// formatted "50%" never has to be parsed back. Seeded during the render
	// that starts the edit, keyed on editingIndex alone: value updates
	// mid-edit don't overwrite what is being typed.
	$effect.pre(() => {
		const index = editingIndex;
		untrack(() => {
			if (index !== null) inputValue = String(values[index]);
		});
	});
	$effect(() => {
		if (editingIndex === null) return;
		const frame = requestAnimationFrame(() => inputRef?.select());
		return () => cancelAnimationFrame(frame);
	});

	// Clamp to min/max, then snap to the nearest `steps` entry or the step
	// grid. Unparseable input (empty, a lone "-") cancels instead.
	const commitEdit = (index: number) => {
		const parsed = parseFloat(inputValue);
		if (!isNaN(parsed)) {
			const clamped = Math.max(min, Math.min(max, parsed));
			const snapped = stepValues
				? stepValues[nearestStepIndex(clamped, stepValues)]
				: Math.round((clamped - min) / step) * step + min;
			onCommitEdit(index, snapped);
		} else {
			onCancelEdit();
		}
	};
</script>

{#snippet renderValue(index: number)}
	{#if editingIndex === index}
		<span class="inline-grid text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)]">
			<!-- Ghosts for layout stability: the widest possible value -->
			{#each [min, max] as v (v)}
				<span
					class="col-start-1 row-start-1 invisible"
					style:font-variation-settings={fontWeights.normal}
					aria-hidden="true"
				>
					{label ? `${label}: ` : ''}{formatValue(v)}
				</span>
			{/each}
			<span class="col-start-1 row-start-1 flex items-center gap-1">
				{#if label}
					<span class="text-muted-foreground">{label}:</span>
				{/if}
				<!-- The 5ch box is measured in this slot's own size, not the
				     input's, so it keeps its desktop width when touch screens set
				     the digits in 16px (3 digits and a decimal fit) and the track
				     beside the value never shifts further than it does on
				     desktop. -->
				<span class="inline-flex w-[5ch] shrink-0">
					<!-- List values sit off any grid, so the input takes step="any"
					     and commitEdit snaps to the list instead. -->
					<input
						bind:this={inputRef}
						type="number"
						value={inputValue}
						{min}
						{max}
						step={stepValues ? 'any' : step}
						oninput={(e) => (inputValue = e.currentTarget.value)}
						onblur={() => commitEdit(index)}
						onkeydown={(e) => {
							if (e.key === 'Enter') commitEdit(index);
							if (e.key === 'Escape') onCancelEdit();
						}}
						aria-label={`Edit slider value${isRange ? (index === 0 ? ' (start)' : ' (end)') : ''}`}
						class={cn(
							'w-full min-w-0 bg-transparent text-foreground outline-none border-b border-border text-center',
							fieldTouchClass,
							shape.input,
						)}
						style:font-variation-settings={fontWeights.normal}
					/>
				</span>
			</span>
		</span>
	{:else}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<!-- Svelte: a pointer shortcut, as upstream says above; the keyboard uses the arrow keys. -->
		<span class="cursor-text select-none" onclick={() => onStartEdit(index)}>
			{formatValue(values[index])}
		</span>
	{/if}
{/snippet}

<!-- Either end of the scale can print the widest string (a negative min
     carries a minus sign), so both are stacked as ghosts and the grid cell
     takes the wider one. Range mode reserves both ends plus the separator.
     The separator copies the visible one's markup so the widths match. -->
{#snippet ghostFor(v: number)}
	{@const text = formatValue(v)}
	{label ? `${label}: ` : ''}{text}{#if isRange}<span class="mx-1">–</span>{text}{/if}
{/snippet}

<!-- Weight, not color, signals interaction: normal → semibold over 100ms while
     hovered or pressed. tabular-nums plus a ghost set at semibold (the
     heaviest this label gets) keep the box from changing width. -->
<span
	class={cn(
		'inline-grid shrink-0 text-[length:var(--fs-body,13px)] leading-none text-muted-foreground transition-[font-variation-settings] duration-100',
		'tabular-nums',
	)}
	style:font-variation-settings={isInteracting ? fontWeights.semibold : fontWeights.normal}
>
	<!-- Invisible ghosts: they reserve the width of the widest possible value -->
	{#each [min, max] as ghost, i (i)}
		<span
			class="col-start-1 row-start-1 invisible whitespace-nowrap"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{@render ghostFor(ghost)}
		</span>
	{/each}
	<!-- While editing, the edit slot draws its own label beside the input. Svelte: written
	     without whitespace between the parts, as JSX renders them. -->
	<span class="col-start-1 row-start-1 whitespace-nowrap"
		>{#if label && editingIndex === null}<span class="text-muted-foreground">{`${label}: `}</span
			>{/if}{#if isRange}{@render renderValue(0)}<span class="mx-1 text-muted-foreground">–</span
			>{@render renderValue(1)}{:else}{@render renderValue(0)}{/if}</span
	>
</span>
