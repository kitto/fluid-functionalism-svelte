<!-- Ported from mickadesign/fluid-functionalism lib/docs/DocPage.tsx @ 6c7bfa59 (DocSection) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import DocSectionTitle from './doc-section-title.svelte';

	interface DocSectionProps {
		/** Omit it when what's inside carries the heading itself (a table with
		 *  the title on its toolbar's row: see DocSectionTitle). */
		title?: string;
		children: Snippet;
	}

	let { title, children }: DocSectionProps = $props();
</script>

<!-- Section headings are the title role of the type scale (see /docs/sizes).
     The extra top padding (over the page's gap-8) lets each section breathe
     and makes the title read as a fresh start rather than a caption for
     whatever sat above it. The heading's negative margin tucks the
     description against its title (8px) while the gap gives the content
     below the description a fuller 16px. -->
<div class="flex flex-col gap-4 pt-6">
	{#if title !== undefined}
		<DocSectionTitle class="-mb-2">{title}</DocSectionTitle>
	{/if}
	{@render children()}
</div>
