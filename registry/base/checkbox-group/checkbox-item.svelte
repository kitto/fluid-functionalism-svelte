<!-- Ported from mickadesign/fluid-functionalism registry/base/checkbox-group.tsx @ d26eb157 (CheckboxItem) -->
<script lang="ts">
	import { animate } from 'motion';
	import { Checkbox as CheckboxPrimitive } from '@mattpilott/base-ui-svelte/checkbox';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		pointerFocusRedirect,
		useCheckboxGroup,
		type CheckboxItemProps,
	} from './checkbox-group.js';

	let {
		label,
		index,
		checked,
		onToggle,
		class: className,
		ref = $bindable(null),
		...props
	}: CheckboxItemProps = $props();

	let internalRef = $state<HTMLDivElement | null>(null);
	const group = useCheckboxGroup();

	useRegisterFluidHoverItem(
		() => group.registerItem,
		() => index,
		() => internalRef,
	);

	const isActive = $derived(group.activeIndex === index);
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	function attachRow(node: HTMLDivElement) {
		internalRef = node;
		ref = node;
		return () => {
			if (internalRef === node) internalRef = null;
			if (ref === node) ref = null;
		};
	}

	// initial={false}: a row checked at mount shows the finished check
	// instead of drawing it.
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

<!-- Every row is its own tab stop: checkboxes toggle independently, so
     there is no roving tabindex.
     The row, not the primitive, carries the role, state and name: it is
     the element that takes focus. -->
<div
	{@attach attachRow}
	data-fluid-hover-index={index}
	tabindex={0}
	role="checkbox"
	aria-checked={checked}
	aria-label={label}
	onclick={onToggle}
	onmousedown={(e) => {
		// Clicking the 16px checkbox square would natively focus the hidden
		// primitive (nearest focusable ancestor of the click target), after
		// which arrow-key nav dead-zones: the group keydown handler can't
		// find the target among the row wrappers. Prevent the native focus
		// move (click still fires) and land focus on the row instead. Skip
		// genuinely interactive children so we don't hijack their focus.
		const interactive = (e.target as HTMLElement).closest(
			'button:not([tabindex="-1"]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
		);
		if (interactive && interactive !== e.currentTarget) return;
		e.preventDefault();
		pointerFocusRedirect.current = true;
		try {
			e.currentTarget.focus();
		} finally {
			pointerFocusRedirect.current = false;
		}
	}}
	onkeydown={(e) => {
		// The row is a div, so it handles Space and Enter itself;
		// preventDefault keeps Space from scrolling the page.
		if (e.key === ' ' || e.key === 'Enter') {
			e.preventDefault();
			onToggle();
		}
	}}
	class={cn(
		// A floor, not a fixed height: one line sits on the ladder's control
		// height (the padding alone stays under it, so the text-box trim on
		// the label can't shrink the row), and a long label wraps and grows
		// the row instead of spilling into the next one.
		`relative z-10 flex ${compact ? 'min-h-7 py-2' : 'min-h-9 py-3'} items-center ${sizeClasses.gap} ${shape.item} ${sizeClasses.px} cursor-pointer outline-none`,
		className,
	)}
	{...props}
>
	<!-- Checkbox: Base UI primitive for accessibility. It has no
	     onCheckedChange on purpose; the row toggles for it (see onClick).
	     Out of the tab order and hidden from assistive tech: the row already
	     is the checkbox, so exposing the primitive too would announce every
	     option twice.
	     A click on the square reaches the row's onClick once: Base UI
	     replays it on its hidden input but stops that copy there (since
	     1.7), so the original must bubble. Listening to onCheckedChange
	     as well would toggle a second time and undo the first.
	     Svelte: the primitive's `checked` is bindable, so its change is vetoed and `checked`
	     stays with the parent, as upstream's controlled primitive leaves it. -->
	<CheckboxPrimitive.Root
		{checked}
		onCheckedChange={(_next, details) => details.cancel()}
		tabindex={-1}
		aria-hidden="true"
		class={cn(
			'relative shrink-0 appearance-none bg-transparent p-0 border-0 outline-none cursor-pointer',
			compact ? 'w-[14px] h-[14px]' : 'w-[16px] h-[16px]',
		)}
	>
		<!-- Border -->
		<!-- Checked: the border turns transparent and the check alone marks
		     the state. Unchecked: hover or focus darkens it from border to
		     neutral-400 (neutral-500 dark) over 80ms. -->
		<div
			class={cn(
				'absolute inset-0 border-solid transition-[border-color] duration-80',
				shape.variant === 'sharp' ? 'rounded-none' : compact ? 'rounded-[4px]' : 'rounded-[5px]',
				checked
					? 'border-[1.5px] border-transparent'
					: isActive
						? 'border-[1.5px] border-neutral-400 dark:border-neutral-500'
						: 'border-[1.5px] border-border',
			)}
		></div>
		<!-- Check mark -->
		<!-- keepMounted hands unmounting to AnimatePresence: without it Base UI
		     drops the indicator as soon as the box unchecks and the retract
		     never plays. -->
		<CheckboxPrimitive.Indicator keepMounted>
			{#snippet render(indicatorProps)}
				<!-- Svelte: no drag or animation handlers to strip, as motion.svg needs upstream. -->
				{#if checked}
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
						class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-foreground"
						out:retract
					>
						<!-- The check draws itself: pathLength 0 → 1 over
						     0.08s easeOut on check, back to 0 over 0.04s
						     easeIn on uncheck. -->
						<path
							d="M6 12L10 16L18 8"
							style={motionStyle(checkMotion)}
							{@attach motion(checkMotion)}
						/>
					</svg>
				{/if}
			{/snippet}
		</CheckboxPrimitive.Indicator>
	</CheckboxPrimitive.Root>

	<!-- Label -->
	<!-- Both stacked spans carry the text-box trim so the invisible bold
	     sizer and the visible label keep identical boxes. -->
	<span class={cn('inline-grid min-w-0 [overflow-wrap:anywhere]', sizeClasses.text)}>
		<!-- Always semibold, so the grid cell is sized for the heaviest
		     weight and the row never shifts when the label gains weight. -->
		<span
			class="col-start-1 row-start-1 invisible [text-box:trim-both_cap_alphabetic]"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{label}
		</span>
		<!-- Weight changes only when checked ('wght' 400 → 550), so weight
		     marks state; color goes muted → foreground when checked, hovered
		     or focused. Both transition over 80ms. -->
		<span
			class={cn(
				'col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]',
				checked || isActive ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={checked ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
	</span>
</div>
