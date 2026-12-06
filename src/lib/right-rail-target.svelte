<!-- Ported from mickadesign/fluid-functionalism lib/right-rail.tsx @ 033f95e7 (RightRailTarget) -->
<script lang="ts">
	// Rendered inside the right panel. `display: contents` so it adds no box (and
	// no stray flex gap) until a page portals content into it.
	import { useRightRail } from './right-rail.svelte.js';

	const rail = useRightRail();
</script>

<div
	class="contents"
	{@attach (node) => {
		rail.setNode(node);
		return () => rail.setNode(null);
	}}
></div>
