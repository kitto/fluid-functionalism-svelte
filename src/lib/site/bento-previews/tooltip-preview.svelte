<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (TooltipPreview) -->
<script lang="ts">
	// Svelte: the Base UI flavor's Tooltip, where upstream's tile draws the Radix one.
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { TOOLTIP_COPY } from '../demo-data.js';
</script>

<div class="relative z-10">
	<Tooltip content={TOOLTIP_COPY.content}>
		{#snippet children(props)}
			<Button {...props} variant="secondary" size="sm">{TOOLTIP_COPY.trigger}</Button>
		{/snippet}
	</Tooltip>
</div>
