<!-- Ours: /docs inside the docs shell, with upstream's app/docs/layout.tsx column. -->
<script lang="ts">
	import DocsShell from '#lib/docs/docs-shell.svelte';
	import { setHighlighted } from '#lib/docs/highlighted.js';

	let { data, children } = $props();

	// The page's samples, colored at build time (+layout.server.ts).
	setHighlighted(() => data.highlighted);
</script>

<DocsShell>
	<!-- As upstream's app/docs/layout.tsx. -->
	<div class="py-20 sm:py-28 w-full max-w-[680px] mx-auto mt-12 lg:mt-0">
		{@render children()}
	</div>
</DocsShell>
