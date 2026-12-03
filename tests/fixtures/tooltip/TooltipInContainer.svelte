<script lang="ts">
	import { Tooltip, TooltipPortalContainer } from '#lib/components/ui/tooltip/index.js';

	let container = $state<HTMLElement | null>(null);
</script>

<div data-testid="container" bind:this={container}></div>
<TooltipPortalContainer value={container}>
	<Tooltip content="Inside" forceOpen>
		{#snippet children(props)}
			<button {...props}>I</button>
		{/snippet}
	</Tooltip>
</TooltipPortalContainer>
