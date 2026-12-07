<!-- Ported from mickadesign/fluid-functionalism registry/base/tabs.tsx @ 033f95e7 (TabsItem) -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Tabs as TabsPrimitive } from '@mattpilott/base-ui-svelte/tabs';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useTabs, type TabsItemProps } from './tabs.js';

	let {
		icon: Icon,
		label,
		index,
		class: className,
		ref = $bindable(null),
		...props
	}: TabsItemProps = $props();

	let internalRef = $state<HTMLElement | null>(null);
	// The collapsing label animates to a MEASURED layout width, not "auto":
	// framer resolves an "auto" target from the element's *visual*
	// (transformed) size, so under a scaled ancestor (e.g. /demo's card) the
	// spring overshoots to scale-x the real width and snaps when "auto"
	// lands. offsetWidth and ResizeObserver are transform-immune — same
	// setup as the accordions' height animation.
	let labelWidth = $state<number | null>(null);
	function measureLabel(el: HTMLSpanElement) {
		const update = () => (labelWidth = el.offsetWidth);
		update();
		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	}
	const shape = useShape();
	const sizeClasses = useSize();
	const tabs = useTabs();

	$effect(() => {
		const element = internalRef;
		const i = index;
		tabs.registerTab(i, element);
		return () => tabs.registerTab(i, null, element);
	});

	const isSelected = $derived(tabs.selectedIndex === index);
	const isActive = $derived(tabs.hoveredIndex === index || isSelected);
	const collapseLabel = $derived(tabs.activeLabel && !!Icon);
	const showLabel = $derived(!collapseLabel || isSelected);

	// Svelte: AnimatePresence's `initial={false}`. The label present on mount shows without its
	// entrance; one that appears later runs it.
	let mounted = false;
	onMount(() => {
		mounted = true;
	});
	const labelMotion = (): MotionProps => ({
		initial: mounted ? { width: 0, opacity: 0, marginLeft: 0 } : false,
		animate: {
			...(labelWidth != null ? { width: labelWidth } : null),
			opacity: 1,
			// 8px matches the ladder's icon-to-label gap (gap-2); the
			// compact 6px is its own value, 2px wider than gap-1.
			marginLeft: sizeClasses.variant === 'compact' ? 6 : 8,
		},
		transition: {
			...spring.fast,
			opacity: { duration: 0.06 },
		},
	});
</script>

{#snippet labelContent()}
	<!-- Both stacked spans carry the text-box trim so the invisible bold
	     sizer and the visible label keep identical boxes. -->
	<span {@attach measureLabel} class={cn('inline-grid whitespace-nowrap', sizeClasses.text)}>
		<span
			class="col-start-1 row-start-1 invisible [text-box:trim-both_cap_alphabetic]"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{label}
		</span>
		<span
			class={cn(
				'col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]',
				isActive ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={isSelected ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
	</span>
{/snippet}

<!-- Base UI Tab renders a native <button type="button"> and wires
     role="tab", aria-selected, roving tabindex, and activation for us.
     id/aria-controls are only overridden when an idPrefix is supplied so
     externally rendered TabsPanel elements stay linked. -->
<TabsPrimitive.Tab
	bind:ref={
		() => internalRef,
		(node) => {
			internalRef = node;
			ref = node as HTMLButtonElement | null;
		}
	}
	value={index}
	data-fluid-hover-index={index}
	id={tabs.idPrefix ? `${tabs.idPrefix}-tab-${index}` : undefined}
	aria-controls={tabs.idPrefix ? `${tabs.idPrefix}-panel-${index}` : undefined}
	aria-label={collapseLabel && !showLabel ? label : undefined}
	class={cn(
		// Fixed heights (was py-2 around a 19.5px line box ≈ 35.5px) so the
		// text-box trim on the label doesn't shrink the tab. Standalone
		// pills sit directly on the ladder's control height.
		'relative z-10 flex items-center cursor-pointer bg-transparent border-none outline-none',
		sizeClasses.control,
		sizeClasses.px,
		!collapseLabel && sizeClasses.gap,
		shape.bg,
		className,
	)}
	{...props}
>
	{#if Icon}
		<Icon
			size={sizeClasses.icon}
			strokeWidth={isActive ? 2 : 1.5}
			class={cn(
				'shrink-0 transition-[color,stroke-width] duration-80',
				isActive ? 'text-foreground' : 'text-muted-foreground',
			)}
		/>
	{/if}
	{#if collapseLabel}
		{#if showLabel}
			<!-- Until the measurement lands, let CSS resolve the width
			     instead of handing framer "auto": framer resolves an "auto"
			     target from the element's *visual* size, so under a scaled
			     ancestor (the /demo card, ~1.76x) it writes back a layout
			     width that much too wide, then springs back down when the
			     measured value arrives — the selected tab visibly pulses on
			     arrival. Plain CSS auto is the true layout width, and the
			     measured number that follows matches it exactly. -->
			<span
				class="overflow-hidden"
				style:width={labelWidth == null ? 'auto' : undefined}
				style={motionStyle(labelMotion)}
				{@attach motion(labelMotion)}
				out:presence={{
					exit: { width: 0, opacity: 0, marginLeft: 0 },
					transition: { ...spring.fast, opacity: { duration: 0.06 } },
				}}
			>
				{@render labelContent()}
			</span>
		{/if}
	{:else}
		{@render labelContent()}
	{/if}
</TabsPrimitive.Tab>
