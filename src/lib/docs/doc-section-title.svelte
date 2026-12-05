<!-- Ported from mickadesign/fluid-functionalism lib/docs/DocPage.tsx @ 033f95e7 (DocSectionTitle) -->
<script lang="ts">
	/** A section's heading, for content that places it itself. */
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';

	let { children, class: className }: { children: Snippet; class?: string } = $props();
</script>

<h2
	class={'text-site-title text-foreground leading-none' + (className ? ` ${className}` : '')}
	style:font-variation-settings={fontWeights.semibold}
>
	{@render children()}
</h2>
