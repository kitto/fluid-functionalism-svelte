<!-- Ported from mickadesign/fluid-functionalism app/docs/motion/page.tsx @ d26eb157 (Code) -->
<script lang="ts">
	// Upstream defines this inline code chip in each system page; one shared copy here.
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<code
	class="mx-1 rounded bg-[light-dark(#EBEBED,#2C2C2C)] px-1 py-0.5 text-site-caption text-foreground"
	>{@render children()}</code
>
