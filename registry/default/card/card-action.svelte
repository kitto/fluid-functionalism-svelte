<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 6c7bfa59 (CardAction) -->
<script lang="ts">
	// ── CardAction ───────────────────────────────────────────
	// Pinned to the header's top-right column (shadcn's slot). Sits above the
	// stretched overlay so any control inside stays independently clickable.
	import { cn } from '#lib/utils.js';
	import type { CardPartProps } from './card.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: CardPartProps = $props();
</script>

<div
	bind:this={ref}
	data-slot="card-action"
	class={cn(
		'relative z-30 col-start-2 row-span-2 row-start-1 self-start justify-self-end',
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
