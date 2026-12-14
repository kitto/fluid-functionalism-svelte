<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ d26eb157 (StreamingDescription) -->
<script lang="ts">
	let {
		text,
		active,
		done,
		charsPerTick = 3,
		tickMs = 16,
	}: {
		text: string;
		active: boolean;
		done: boolean;
		charsPerTick?: number;
		tickMs?: number;
	} = $props();

	// Svelte: upstream's useStreamingText, inline.
	let count = $state(0);
	const len = $derived(text.length);

	$effect(() => {
		if (!active) {
			count = 0;
			return;
		}
		if (count >= len) return;
		const id = setTimeout(() => (count = Math.min(count + charsPerTick, len)), tickMs);
		return () => clearTimeout(id);
	});

	const displayed = $derived(!active ? text : text.slice(0, count));
	const show = $derived(done ? text : displayed);
</script>

{#if show}
	<span class="text-site-body text-muted-foreground leading-4.5">
		{show}
	</span>
{/if}
