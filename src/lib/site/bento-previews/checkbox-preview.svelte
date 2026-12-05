<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 033f95e7 (CheckboxPreview) -->
<script lang="ts">
	// Svelte: the Base UI flavor's CheckboxGroup, where upstream's tile draws the Radix one.
	import { SvelteSet } from 'svelte/reactivity';
	import { CheckboxGroup, CheckboxItem } from '#lib/components/ui/checkbox-group/index.js';
	import { CHECKBOX_ITEMS } from '../demo-data.js';

	// Two neighbours start checked, so the tile shows the merged selection fill.
	const checked = new SvelteSet([1, 2]);
</script>

<div class="w-full max-w-[220px]">
	<CheckboxGroup checkedIndices={checked}>
		{#each CHECKBOX_ITEMS as item, i (item.id)}
			<CheckboxItem
				index={i}
				label={item.label}
				checked={checked.has(i)}
				onToggle={() => {
					if (checked.has(i)) checked.delete(i);
					else checked.add(i);
				}}
			/>
		{/each}
	</CheckboxGroup>
</div>
