<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-workspace-header.tsx @ d26eb157 (WorkspaceTile) -->
<script lang="ts">
	/** The 20px letter-tile treatment the switcher's trigger and its menu rows
	 *  share — squared to the shape system, semibold 10px glyph. */
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import type { WorkspaceTileProps } from './sidebar-workspace-header.js';

	let { children, class: className }: WorkspaceTileProps = $props();
	const shape = useShape();
</script>

<span
	class={cn(
		'flex size-5 shrink-0 items-center justify-center bg-foreground text-[length:var(--fs-micro-compact,10px)] leading-[var(--lh-micro-compact,12px)] text-background',
		{ pill: 'rounded-full', rounded: 'rounded-md', sharp: 'rounded-[1px]' }[shape.variant],
		className,
	)}
	style:font-variation-settings={fontWeights.semibold}
>
	{#if typeof children === 'string'}{children}{:else}{@render children()}{/if}
</span>
