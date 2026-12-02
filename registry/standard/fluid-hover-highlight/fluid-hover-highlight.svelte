<!-- Ported from mickadesign/fluid-functionalism registry/standard/fluid-hover-highlight.tsx @ 6c7bfa59 (FluidHoverHighlight) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { resolveHighlightRect, type FluidHoverHighlightProps } from './fluid-hover-highlight.js';

	let props: FluidHoverHighlightProps = $props();
	const rect = $derived(resolveHighlightRect(props));
	const top = $derived(rect?.top ?? null);
	const height = $derived(rect?.height ?? null);
	// The last place it was, so "gone" is reported where it left from.
	let last = { y: 0, height: 0 };
	$effect.pre(() => {
		const onFrame = props.onFrame;
		if (!onFrame) return;
		if (top !== null && height !== null) last = { y: top, height };
		onFrame({ ...last, opacity: top === null ? 0 : 1 });
	});
</script>

{#if rect}
	<div
		data-slot="fluid-hover-highlight"
		class={cn('pointer-events-none absolute left-0 top-0 bg-hover', props.class)}
		style:transform="translate({rect.left}px, {rect.top}px)"
		style:width="{rect.width}px"
		style:height="{rect.height}px"
	>
		{@render props.children?.()}
	</div>
{/if}
