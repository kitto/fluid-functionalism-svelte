<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (BadgeDot) -->
<script lang="ts">
	import { badgeColors, type BadgeColor } from '#lib/components/ui/badge/index.js';

	/** A Badge's dot in the Badge's own colors (gray reads as the muted
	 *  foreground there too), for menus listing badge values. */
	let { color }: { color: BadgeColor } = $props();
</script>

<span
	aria-hidden="true"
	class="size-[7px] shrink-0 rounded-full"
	style:background-color={color === 'gray' ? 'var(--muted-foreground)' : badgeColors[color]}
></span>
