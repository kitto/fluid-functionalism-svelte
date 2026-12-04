<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (ScrubColorInput) -->
<script lang="ts">
	import { NumberField } from '@mattpilott/base-ui-svelte/number-field';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import type { ColorInputProps } from './color-picker.svelte.js';

	// Two gestures share one field. Drag sideways on it to scrub (pointer lock,
	// a virtual ↔ cursor, 1px of travel per step); press without dragging to
	// edit as text (focus + select all). At rest the input ignores the pointer
	// so every press reaches the ScrubArea; once editing, presses go to the
	// input for caret placement. Steps: Arrow keys move by nudgeStep (default
	// 1), Shift+Arrow by nudgeShiftStep (default 10).
	let {
		value,
		onCommit,
		ariaLabel,
		width,
		class: className,
		inputClassName,
		align = 'left',
		prefix,
		inputMode = 'numeric',
		nudgeStep,
		nudgeShiftStep,
		hasPercent = false,
		decimals,
		min,
		max,
		wrap = false,
		ref = $bindable(null),
	}: Omit<ColorInputProps, 'scrubbable'> = $props();

	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	let inputRef = $state<HTMLInputElement | null>(null);
	// true = text mode (caret, typing); false = scrub mode (ew-resize cursor,
	// input transparent to the pointer).
	let editing = $state(false);
	// Set on pointerdown inside the scrub area (capture phase, before Base UI
	// focuses the input for scrubbing) so onFocus can tell scrub-focus apart
	// from keyboard/programmatic focus.
	let pointerDownRef = false;

	// The parent passes display strings ("50%", "0.12"); NumberField wants a
	// number, and formats it back through `format` below.
	const numeric = $derived(parseFloat(String(value).replace('%', '')));
	const fieldValue = $derived(Number.isNaN(numeric) ? null : numeric);

	const format = $derived.by(() => {
		const f: Intl.NumberFormatOptions = { useGrouping: false };
		if (decimals != null) {
			f.minimumFractionDigits = decimals;
			f.maximumFractionDigits = decimals;
		} else {
			f.maximumFractionDigits = 0;
		}
		if (hasPercent) {
			// style "unit" + unit "percent" renders "50%" while keeping the
			// numeric value on the 0..100 scale (unlike style "percent").
			f.style = 'unit';
			f.unit = 'percent';
		}
		return f;
	});

	// Svelte: the input reaches both refs (React: setInputRef).
	$effect.pre(() => {
		ref = inputRef;
	});

	// Clamps (or wraps), rounds to the field's precision, and hands the parent
	// a display string in the same shape it passed in.
	const commit = (n: number) => {
		let bounded = n;
		if (wrap && min != null && max != null) {
			// Hue-style wrap: NumberField won't wrap natively, so shim it here
			// (361 → 1, -1 → 359; exactly `max` stays put).
			if (bounded < min || bounded > max) {
				const range = max - min;
				bounded = ((((bounded - min) % range) + range) % range) + min;
			}
		} else {
			if (min != null) bounded = Math.max(min, bounded);
			if (max != null) bounded = Math.min(max, bounded);
		}
		const formatted = decimals != null ? bounded.toFixed(decimals) : String(Math.round(bounded));
		onCommit(hasPercent ? `${formatted}%` : formatted);
	};
</script>

<!-- Wrapping fields give NumberField no bounds: it would clamp 361 to
     360 before commit() got the chance to wrap it to 1. -->
<!-- Svelte: a no-op setter keeps the field controlled by `value` (PORTING.md, Controlled roots). -->
<NumberField.Root
	bind:value={() => fieldValue, () => {}}
	onValueChange={(next, eventDetails) => {
		if (next == null) return;
		const reason = eventDetails.reason;
		// Preserve the old commit-on-blur typing semantics: ignore the
		// per-keystroke parses and let the input-blur change land the final
		// value. Keyboard nudges, scrubbing, and wheel commit immediately.
		if (reason === 'input-change' || reason === 'input-paste' || reason === 'input-clear') {
			return;
		}
		commit(next);
	}}
	onValueCommitted={(_, eventDetails) => {
		// After a scrub gesture ends, drop the focus Base UI placed on the
		// input so the field returns to its rest state (matching the old
		// behavior). For a no-drag press, ScrubArea dispatches a synthetic
		// click right after this, which re-enters edit mode below.
		if (eventDetails.reason === 'scrub') {
			pointerDownRef = false;
			inputRef?.blur();
		}
	}}
	min={wrap ? undefined : min}
	max={wrap ? undefined : max}
	step={nudgeStep ?? 1}
	largeStep={nudgeShiftStep ?? 10}
	{format}
	class={cn(
		'flex items-center bg-transparent hover:bg-hover active:bg-active transition-colors duration-80 focus-within:ring-1 focus-within:ring-[color:var(--focus-ring,#6B97FF)] select-none',
		sizeClasses.control,
		shape.input,
		className,
	)}
	style={width ? `width: ${width}` : undefined}
>
	<NumberField.ScrubArea
		direction="horizontal"
		pixelSensitivity={1}
		onpointerdowncapture={() => {
			pointerDownRef = true;
		}}
		onclick={() => {
			// Real clicks and the synthetic click ScrubArea dispatches after a
			// no-drag press both land here → enter edit mode (focus + select),
			// like the old click-to-edit behavior.
			pointerDownRef = false;
			editing = true;
			inputRef?.focus();
			inputRef?.select();
		}}
		class={cn(
			// Touch screens get 16px digits, and "100%" is 47px wide at 16px:
			// the inset halves there so it fits a 56px channel cell.
			'flex flex-1 min-w-0 items-center self-stretch px-2 pointer-coarse:px-1',
			!editing && 'cursor-ew-resize',
		)}
	>
		<!-- Stands in for the OS cursor, which pointer lock hides: a black
		     ↔ arrow with a white stroke and drop shadow, legible on any
		     surface. -->
		<NumberField.ScrubAreaCursor class="drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
			<svg
				width={24}
				height={14}
				viewBox="0 0 24 14"
				fill="#000"
				stroke="#fff"
				stroke-width={1}
				aria-hidden="true"
			>
				<path d="M0.5 7l5-5v3.5h13V2l5 5-5 5V8.5h-13V12l-5-5z" />
			</svg>
		</NumberField.ScrubAreaCursor>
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
		<NumberField.Input
			bind:ref={inputRef}
			aria-label={ariaLabel}
			inputmode={inputMode}
			onpointerdown={(e: PointerEvent) => {
				// While editing, let the input handle caret placement and text
				// selection itself instead of starting a scrub gesture.
				if (editing) e.stopPropagation();
			}}
			onfocus={(e: FocusEvent & { currentTarget: HTMLInputElement }) => {
				if (pointerDownRef) return; // scrub-initiated focus
				editing = true;
				e.currentTarget.select();
			}}
			onblur={() => {
				editing = false;
			}}
			onkeydown={(e: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
				if (e.key === 'Enter') {
					e.currentTarget.blur();
				} else if (e.key === 'Escape') {
					// Revert the draft like the old input: restore the committed
					// value's text before blurring so the input-blur commit is a
					// no-op.
					const input = e.currentTarget;
					const setter = Object.getOwnPropertyDescriptor(
						window.HTMLInputElement.prototype,
						'value',
					)?.set;
					if (setter && fieldValue != null) {
						const restored =
							decimals != null ? fieldValue.toFixed(decimals) : String(Math.round(fieldValue));
						setter.call(input, hasPercent ? `${restored}%` : restored);
						input.dispatchEvent(new Event('input', { bubbles: true }));
					}
					input.blur();
				}
			}}
			class={cn(
				'flex-1 min-w-0 bg-transparent text-foreground outline-none tabular-nums',
				sizeClasses.field,
				align === 'center' && 'text-center',
				align === 'right' && 'text-right',
				!editing && 'pointer-events-none',
				inputClassName,
			)}
			style="font-variation-settings: {fontWeights.normal}"
		/>
	</NumberField.ScrubArea>
</NumberField.Root>
