<!-- Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ 033f95e7 (AccordionTrigger) -->
<script lang="ts">
	import {
		Accordion as AccordionPrimitive,
		type AccordionTriggerProps as AccordionPrimitiveTriggerProps,
	} from '@mattpilott/base-ui-svelte/accordion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useFluidHoverSelect } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { motion, presence } from '#lib/motion/index.js';
	import {
		useAccordionGroup,
		useAccordionItemContext,
		type AccordionTriggerProps,
	} from './accordion.js';

	let {
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: AccordionTriggerProps = $props();

	const icons = useIcons();
	const ChevronRight = $derived(icons['chevron-right']);
	const groupCtx = useAccordionGroup();
	const item = useAccordionItemContext();
	const shape = useShape();
	const sizeClasses = useSize();
	let isHovered = $state(false);

	const groupHover = $derived.by(
		useFluidHoverSelect(
			groupCtx?.activeStore,
			(active) => active !== null && active === item.index,
		),
	);
	const isActive = $derived(groupCtx?.grouped ? groupHover : isHovered);
	const isOpen = $derived(item.isOpen);

	function attachTrigger(node: HTMLDivElement) {
		item.setTrigger(node);
		return () => item.setTrigger(null);
	}
</script>

{#snippet triggerContent()}
	<!-- Render Header as a <div>. Base UI's Header defaults to <h3>, which
	     would be more semantic but breaks the ancestor selectors the styles
	     rely on. -->
	<AccordionPrimitive.Header render="div">
		<AccordionPrimitive.Trigger
			bind:ref
			class={cn(
				`relative z-10 flex items-center ${sizeClasses.gap} ${shape.item} ${sizeClasses.px} ${sizeClasses.variant === 'compact' ? 'py-1' : 'py-2'} w-full cursor-pointer outline-none select-none`,
				!groupCtx?.grouped &&
					'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] focus-visible:ring-offset-0',
				className,
			)}
			{...props as Omit<AccordionPrimitiveTriggerProps, 'class' | 'children'>}
		>
			<!-- Label with dual-layer text -->
			<span class={cn('inline-grid flex-1 text-left', sizeClasses.text)}>
				<span
					class="col-start-1 row-start-1 invisible"
					style:font-variation-settings={fontWeights.semibold}
					aria-hidden="true"
				>
					{@render children()}
				</span>
				<span
					class={cn(
						'col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80',
						isOpen || isActive ? 'text-foreground' : 'text-muted-foreground',
					)}
					style:font-variation-settings={isOpen ? fontWeights.semibold : fontWeights.normal}
				>
					{@render children()}
				</span>
			</span>

			<!-- Chevron -->
			<span
				class="shrink-0 inline-flex items-center justify-center"
				{@attach motion(() => ({
					animate: { rotate: isOpen ? 90 : 0 },
					transition: spring.fast,
				}))}
			>
				<ChevronRight
					size={sizeClasses.icon}
					strokeWidth={isOpen || isActive ? 2 : 1.5}
					class={cn(
						'transition-[color,stroke-width] duration-80',
						isOpen || isActive ? 'text-foreground' : 'text-muted-foreground',
					)}
				/>
			</span>
		</AccordionPrimitive.Trigger>
	</AccordionPrimitive.Header>
{/snippet}

{#if groupCtx?.grouped}
	<div {@attach attachTrigger}>{@render triggerContent()}</div>
{:else}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="relative"
		onmouseenter={() => (isHovered = true)}
		onmouseleave={() => (isHovered = false)}
	>
		<!-- Open tint, scoped to this row: the panel below keeps the page's
		     own surface, the way a sidebar row highlights without colouring
		     its sub-tree. -->
		{#if isOpen && item.highlight === 'trigger' && isHovered}
			<div
				class={`absolute inset-0 ${shape.bg} bg-accent/20 dark:bg-accent/12 pointer-events-none`}
				{@attach motion(() => ({
					initial: { opacity: 0 },
					animate: { opacity: 1 },
					transition: { duration: 0.12 },
				}))}
				out:presence={{
					// The expanded tint rides the moderate tier, like the grouped
					// one — it marks a state, where the hover fill below tracks the
					// pointer and stays fast.
					exit: { opacity: 0, transition: spring.moderate.exit },
				}}
			></div>
		{/if}
		{#if isHovered}
			<div
				class={`absolute inset-0 ${shape.bg} bg-hover pointer-events-none`}
				{@attach motion(() => ({
					initial: { opacity: 0 },
					animate: { opacity: 1 },
					transition: { duration: 0.08 },
				}))}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
			></div>
		{/if}
		{@render triggerContent()}
	</div>
{/if}
