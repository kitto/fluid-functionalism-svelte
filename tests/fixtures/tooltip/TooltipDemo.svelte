<!-- Fixture for tests/tooltip.test.ts: a bare tooltip, or three in a TooltipGroup. -->
<script lang="ts">
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';

	let {
		group = false,
		shortcut,
		forceOpen,
		delayDuration = 0,
	}: {
		group?: boolean;
		shortcut?: string;
		forceOpen?: boolean;
		delayDuration?: number;
	} = $props();
</script>

{#snippet button(props: Record<string, unknown>, label: string)}
	<button type="button" {...props}>{label}</button>
{/snippet}

{#if group}
	<TooltipGroup delayDuration={0}>
		<div style="display: flex; gap: 8px; padding: 80px;">
			{#each ['Bold', 'Italic', 'Underline'] as name (name)}
				<Tooltip content={name}>
					{#snippet children(props)}{@render button(props, name[0])}{/snippet}
				</Tooltip>
			{/each}
		</div>
	</TooltipGroup>
{:else}
	<div style="padding: 80px;">
		<Tooltip content="Save" {shortcut} {forceOpen} {delayDuration}>
			{#snippet children(props)}{@render button(props, 'S')}{/snippet}
		</Tooltip>
	</div>
{/if}
