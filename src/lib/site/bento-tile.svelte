<!-- Ported from mickadesign/fluid-functionalism app/components/bento-grid.tsx @ 033f95e7 (BentoTileContext.Provider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setBentoTile } from './bento-tile-context.js';

	let { children }: { children: Snippet } = $props();
	setBentoTile(true);
</script>

{@render children()}
