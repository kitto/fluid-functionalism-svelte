<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (TriggerRow) -->
<script lang="ts">
	import {
		Collapsible,
		type CollapsibleTriggerProps,
	} from '@mattpilott/base-ui-svelte/collapsible';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { motion, presence } from '#lib/motion/index.js';
	import type { TriggerRowProps } from './thinking-steps.js';

	/**
	 * Trigger row: hover background, dual-layer variable-weight label, and a
	 * chevron that rotates from right (closed) to down (open). Mirrors the
	 * library's accordion trigger styling.
	 */
	let {
		open,
		running = false,
		meta,
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: TriggerRowProps = $props();

	const icons = useIcons();
	const ChevronRight = $derived(icons['chevron-right']);
	const shape = useShape();
	const sizeClasses = useSize();
	let isHovered = $state(false);
	const highlighted = $derived(open || isHovered);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="relative w-fit"
	onmouseenter={() => (isHovered = true)}
	onmouseleave={() => (isHovered = false)}
>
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
	<Collapsible.Trigger
		bind:ref
		class={cn(
			`relative z-10 flex items-center gap-2.5 ${shape.item} ${sizeClasses.px} ${
				sizeClasses.variant === 'compact' ? 'py-1.5' : 'py-2'
			} cursor-pointer outline-none select-none`,
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] focus-visible:ring-offset-0',
			className,
		)}
		{...props as Omit<CollapsibleTriggerProps, 'class' | 'children'>}
	>
		<!-- Label with dual-layer text (invisible bold layer reserves width) -->
		<span class={cn('inline-grid text-left', sizeClasses.text)}>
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
					highlighted ? 'text-foreground' : 'text-muted-foreground',
					running && 'shimmer-text',
				)}
				style:font-variation-settings={open ? fontWeights.semibold : fontWeights.normal}
			>
				{@render children()}
			</span>
		</span>

		{#if meta != null}
			<span class={cn('shrink-0 tabular-nums text-muted-foreground', sizeClasses.text)}>
				{#if typeof meta === 'function'}{@render meta()}{:else}{meta}{/if}
			</span>
		{/if}

		<!-- Chevron — right when collapsed, rotates 90° down when expanded -->
		<span
			class="shrink-0 inline-flex items-center justify-center"
			{@attach motion(() => ({
				animate: { rotate: open ? 90 : 0 },
				transition: spring.fast,
			}))}
		>
			<ChevronRight
				size={sizeClasses.icon}
				strokeWidth={highlighted ? 2 : 1.5}
				class={cn(
					'transition-[color,stroke-width] duration-80',
					highlighted ? 'text-foreground' : 'text-muted-foreground',
				)}
			/>
		</span>
	</Collapsible.Trigger>
</div>
