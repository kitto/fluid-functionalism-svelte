<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/surface-context.tsx @ d26eb157 (SurfaceProvider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setSurfaceContext } from './surface-context.js';

	let { value, children }: { value: number; children?: Snippet } = $props();

	// Clamped to the ladder: a deep stack keeps resolving to a real surface
	// token instead of a level with no background or shadow defined.
	setSurfaceContext(() => Math.max(1, Math.min(8, value)));
</script>

{@render children?.()}
