<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (ChannelTooltip) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';

	// Channel fields show bare values with no labels, so a tooltip names each
	// one after 300ms of hover.
	let { label, children: content }: { label: string; children: Snippet } = $props();
</script>

<Tooltip content={label} delayDuration={300}>
	{#snippet children(props)}
		<div {...props}>{@render content()}</div>
	{/snippet}
</Tooltip>
