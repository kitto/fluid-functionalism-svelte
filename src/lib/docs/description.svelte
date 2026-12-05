<!-- Ported from mickadesign/fluid-functionalism lib/docs/api/description.tsx @ 033f95e7 (Description) -->
<script lang="ts">
	// A description's `code` spans as inline code (the same text the .md
	// pages render as Markdown), the rest as plain text.
	let { text }: { text: string } = $props();

	const parts = $derived(text.split(/(`[^`]+`)/));
</script>

{#each parts as part, i (i)}
	{#if part.length > 2 && part.startsWith('`') && part.endsWith('`')}
		<code class="font-mono text-site-caption text-foreground">{part.slice(1, -1)}</code>
	{:else}
		{part}
	{/if}
{/each}
