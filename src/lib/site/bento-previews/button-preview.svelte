<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (ButtonPreview) -->
<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { BUTTON_ITEMS } from '../demo-data.js';
</script>

<div class="flex flex-wrap items-center gap-2">
	{#each BUTTON_ITEMS as item (item.label)}
		<Button variant={item.variant} size="sm">{item.label}</Button>
	{/each}
</div>
