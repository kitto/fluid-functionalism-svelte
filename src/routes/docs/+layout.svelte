<!-- Ours: /docs with upstream's app/docs/layout.tsx column; the site shell is the root layout. -->
<script lang="ts">
	import { setHighlighted } from '#lib/docs/highlighted.js';

	let { data, children } = $props();

	// The page's samples, colored at build time (+layout.server.ts).
	setHighlighted(() => data.highlighted);
</script>

<!-- As upstream's app/docs/layout.tsx. -->
<div class="py-20 sm:py-28 w-full max-w-[680px] mx-auto mt-12 lg:mt-0">
	{@render children()}
</div>
