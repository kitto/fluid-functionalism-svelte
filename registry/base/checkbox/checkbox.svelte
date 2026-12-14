<!-- Ported from mickadesign/fluid-functionalism registry/base/checkbox.tsx @ d26eb157 (Checkbox) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// A single checkbox: the CheckboxGroup square on its own. A 1.5px --border
	// box that darkens on hover; checked, the box steps back and a drawn check
	// alone marks the state. Pair it with Field and FieldLabel for its text.
	// ---------------------------------------------------------------------------
	import { animate } from 'motion';
	import { Checkbox as CheckboxPrimitive } from '@mattpilott/base-ui-svelte/checkbox';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import type { CheckboxProps } from './checkbox.js';

	let {
		class: className,
		checked = $bindable(),
		defaultChecked = false,
		indeterminate = false,
		onCheckedChange,
		onkeydown,
		size,
		ref = $bindable(null),
		...props
	}: CheckboxProps = $props();

	// Controlled or not, the check's enter and exit need the state in
	// render, so the uncontrolled value is mirrored here.
	// svelte-ignore state_referenced_locally
	let uncontrolled = $state(defaultChecked);
	const isChecked = $derived(checked ?? uncontrolled);
	// The dash wins over the check, the way the primitives report it.
	const glyph = $derived(indeterminate ? 'dash' : isChecked ? 'check' : null);
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const shape = useShape();
	const sharp = $derived(shape.variant === 'sharp');

	// keepMounted hands unmounting to AnimatePresence so the retract
	// plays; initial={false} shows a box checked at mount finished.
	// Svelte: the svg's own `{#if}` plays the retract, and a check present at mount skips its draw.
	let mounted = false;
	$effect(() => {
		mounted = true;
	});
	const draw = () => (mounted ? { pathLength: 0 } : (false as const));
	function retract(node: Element) {
		const path = node.querySelector('path');
		if (path) animate(path, { pathLength: 0 }, { duration: 0.04, ease: 'easeIn' });
		return { duration: 40 };
	}
	const checkMotion = (): MotionProps => ({
		initial: draw(),
		animate: { pathLength: 1, transition: { duration: 0.08, ease: 'easeOut' } },
	});
</script>

<CheckboxPrimitive.Root
	bind:ref
	data-slot="checkbox"
	checked={isChecked}
	{indeterminate}
	onCheckedChange={(next) => {
		// Svelte: `checked` takes the change too, so a parent that binds it gets it, even one
		// that starts it unset; upstream's parent takes it from onCheckedChange instead.
		uncontrolled = next;
		checked = next;
		onCheckedChange?.(next);
	}}
	onkeydown={(e: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) => {
		// In a choice card (a FieldLabel around a whole Field) the box
		// reads as an option to pick, so Enter toggles it like Space. A
		// plain checkbox, even inside a label, leaves Enter to submit its
		// form.
		const card = e.currentTarget.closest('[data-slot=field-label]');
		if (e.key === 'Enter' && !e.repeat && card?.querySelector(':scope > [data-slot=field]')) {
			e.preventDefault();
			e.currentTarget.click();
		}
		onkeydown?.(e);
	}}
	class={cn(
		'relative inline-block shrink-0 cursor-pointer border-[1.5px] border-solid border-border bg-transparent p-0 outline-none',
		// Base UI's hidden form input is `position: fixed`, and every
		// fixed element is a layer of its own that splits what paints
		// around it into more: a box per row cut a 34-row table into 230
		// layers (440MB) that painted a few at a time. Absolute, it is
		// as hidden and costs nothing. Its fixed offsets go too, so it
		// stays where it is in the flow: at the top left of a far
		// ancestor, a label click that focuses it scrolled the page there.
		'[&+input]:absolute! [&+input]:inset-auto!',
		'transition-[border-color] duration-80',
		// Hovering the box, or the Field row it sits in, darkens the
		// border; a checked box keeps it clear at rest and brings it back
		// on hover.
		'hover:not-data-checked:border-foreground/40 group-hover/field:not-data-checked:border-foreground/40',
		'data-checked:border-transparent data-indeterminate:border-transparent',
		'hover:data-checked:border-foreground/40 group-hover/field:not-data-disabled:data-checked:border-foreground/40',
		'aria-invalid:not-data-checked:border-destructive/50',
		'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
		'data-disabled:pointer-events-none data-disabled:opacity-50',
		compact ? 'size-[14px]' : 'size-4',
		sharp ? 'rounded-none' : compact ? 'rounded-[4px]' : 'rounded-[5px]',
		className,
	)}
	{...props}
>
	<CheckboxPrimitive.Indicator keepMounted>
		{#snippet render(indicatorProps)}
			<!-- Svelte: no drag or animation handlers to strip, as motion.svg needs upstream. -->
			{#if glyph}
				<svg
					{...indicatorProps as Record<string, unknown>}
					width={compact ? 16 : 18}
					height={compact ? 16 : 18}
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width={2}
					stroke-linecap="round"
					stroke-linejoin="round"
					class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-foreground"
					out:retract
				>
					<!-- The check (or dash) draws itself: pathLength 0 → 1 over 0.08s
					     easeOut, back to 0 over 0.04s easeIn. -->
					{#key glyph}
						<path
							d={glyph === 'dash' ? 'M7 12H17' : 'M6 12L10 16L18 8'}
							style={motionStyle(checkMotion)}
							{@attach motion(checkMotion)}
						/>
					{/key}
				</svg>
			{/if}
		{/snippet}
	</CheckboxPrimitive.Indicator>
</CheckboxPrimitive.Root>
