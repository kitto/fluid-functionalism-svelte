<script lang="ts">
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';

	let { followCursor }: { followCursor?: 'x' | 'y' } = $props();
</script>

<Tooltip content="Follow" forceOpen {followCursor}>
	{#snippet children(props)}
		<button {...props} style="height: 200px">F</button>
	{/snippet}
</Tooltip>
