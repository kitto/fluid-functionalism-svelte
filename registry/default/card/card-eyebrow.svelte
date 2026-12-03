<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 6c7bfa59 (CardEyebrow) -->
<script lang="ts">
	// ── CardEyebrow ──────────────────────────────────────────
	// Small label above the title (e.g. "New Model"). Deprecated: Fluid
	// Functionalism doesn't use eyebrows, a card starts with its title. Kept so
	// existing code keeps compiling.
	/** @deprecated No eyebrows: a card starts with its title. */
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import type { CardPartProps } from './card.svelte.js';

	let {
		class: className,
		ref = $bindable(null),
		children,
		...props
	}: CardPartProps<HTMLSpanElement> = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<span
	bind:this={ref}
	data-slot="card-eyebrow"
	class={cn(
		typeClass('caption', compact ? 'compact' : 'default'),
		'text-muted-foreground',
		className,
	)}
	style:font-variation-settings={fontWeights.semibold}
	{...props}
>
	{@render children?.()}
</span>
