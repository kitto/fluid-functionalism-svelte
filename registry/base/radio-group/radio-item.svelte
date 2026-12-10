<!-- Ported from mickadesign/fluid-functionalism registry/base/radio-group.tsx @ d26eb157 (RadioItem) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Radio as RadioPrimitive } from '@mattpilott/base-ui-svelte/radio';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		pointerFocusRedirect,
		useRadioGroupContext,
		type RadioItemProps,
	} from './radio-group.js';

	let {
		label,
		index,
		selected,
		onSelect,
		value,
		class: className,
		ref = $bindable(null),
		...props
	}: RadioItemProps = $props();

	let internalRef = $state<HTMLDivElement | null>(null);
	const group = useRadioGroupContext();

	useRegisterFluidHoverItem(
		() => group.registerItem,
		() => index,
		() => internalRef,
	);

	// Svelte: tells the group this row's value and `selected`, for upstream's scan of its children.
	const remove = untrack(() =>
		group.addItem({
			index: () => index,
			value: () => value,
			selected: () => selected,
		}),
	);
	$effect(() => () => remove());

	const isActive = $derived(group.activeIndex === index);
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	// Value equality decides when both the item and the group have a value;
	// otherwise the item's own `selected` wins over the group's selectedIndex.
	const isSelected = $derived(
		value !== undefined && group.selectedValue !== undefined
			? group.selectedValue === value
			: (selected ?? group.selectedIndex === index),
	);

	// Value mode reports through the group's onValueChange, index and per-item
	// modes through onSelect; both fire when both are wired.
	const handleSelect = () => {
		if (value !== undefined) {
			group.onValueChange?.(value);
		}
		onSelect?.();
	};

	function attachRow(node: HTMLDivElement) {
		internalRef = node;
		ref = node;
		return () => {
			if (internalRef === node) internalRef = null;
			if (ref === node) ref = null;
		};
	}

	// Svelte: AnimatePresence's `initial={false}` for the dot.
	const dots = presenceGroup();
	const dotMotion = (): MotionProps => ({
		initial: dots.initial({
			opacity: 0,
			scale: 0.3,
		}),
		animate: { opacity: 1, scale: 1 },
		transition: spring.fast,
	});
</script>

<!-- Roving tabindex: selected item is the tab stop; with no selection the
     first item takes it so the group stays keyboard-reachable.
     The row, not the primitive, carries the role, state and name: it is
     the element that takes focus. -->
<div
	{@attach attachRow}
	data-fluid-hover-index={index}
	tabindex={isSelected ? 0 : !group.hasSelection && index === 0 ? 0 : -1}
	role="radio"
	aria-checked={isSelected}
	aria-label={label}
	onclick={handleSelect}
	onmousedown={(e) => {
		// Pin focus to the row wrapper on press: the group keydown handler
		// only finds targets among the row wrappers, so focus anywhere else
		// dead-zones arrow-key nav. Prevent the native focus move (click
		// still fires) and land focus on the row instead. Skip genuinely
		// interactive children so we don't hijack their focus.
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
			handleSelect();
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
	<!-- Radio circle -->
	<div
		class={cn('relative shrink-0', compact ? 'w-[14px] h-[14px]' : 'w-[16px] h-[16px]')}
		{@attach dots.attach}
	>
		<!-- Border -->
		<!-- Selected: the border turns transparent and the dot alone marks
		     the state. Unselected: hover or focus darkens it from border to
		     neutral-400 (neutral-500 dark) over 80ms. -->
		<div
			class={cn(
				'absolute inset-0 rounded-full border-solid transition-[border-color] duration-80',
				isSelected
					? 'border-[1.5px] border-transparent'
					: isActive
						? 'border-[1.5px] border-neutral-400 dark:border-neutral-500'
						: 'border-[1.5px] border-border',
			)}
		></div>
		<!-- Dot -->
		<!-- Pops in on spring.fast from scale 0.3 and opacity 0, and shrinks
		     back out over 0.04s. -->
		<!-- initial={false}: a row selected at mount shows the dot at
		     full size instead of popping it in, so default selections
		     don't animate on page load. -->
		{#if isSelected}
			<div
				class="absolute inset-0 flex items-center justify-center"
				style={motionStyle(dotMotion)}
				{@attach motion(dotMotion)}
				out:presence={{ exit: { opacity: 0, scale: 0.3, transition: { duration: 0.04 } } }}
			>
				<div
					class={cn('rounded-full bg-foreground', compact ? 'w-[7px] h-[7px]' : 'w-[8px] h-[8px]')}
				></div>
			</div>
		{/if}
	</div>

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
		<!-- Weight changes only when selected ('wght' 400 → 550), so weight
		     marks state; color goes muted → foreground when selected, hovered
		     or focused. Both transition over 80ms. -->
		<span
			class={cn(
				'col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]',
				isSelected || isActive ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={isSelected ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
	</span>

	<!-- Hidden Base UI Radio input for accessibility -->
	<!-- Value mode only. Out of the tab order and hidden from assistive
	     tech: the row already is the radio, so exposing the primitive too
	     would announce every option twice. -->
	{#if value !== undefined}
		<RadioPrimitive.Root {value} class="sr-only" tabindex={-1} aria-hidden="true" />
	{/if}
</div>
