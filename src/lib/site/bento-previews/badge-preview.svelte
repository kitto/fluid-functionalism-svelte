<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 033f95e7 (BadgePreview) -->
<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { BADGE_ITEMS } from '../demo-data.js';
</script>

<div class="flex flex-wrap gap-1.5 items-center">
	{#each BADGE_ITEMS as item (item.label)}
		<Badge variant="dot" color={item.color}>{item.label}</Badge>
	{/each}
</div>
