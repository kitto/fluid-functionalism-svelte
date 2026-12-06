<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 033f95e7 (RadioGroupPreview) -->
<script lang="ts">
	// Svelte: the Base UI flavor's RadioGroup (an index, where the Radix one upstream's tile
	// draws takes a value).
	import { RadioGroup, RadioItem } from '#lib/components/ui/radio-group/index.js';
	import { RADIO_DEFAULT, RADIO_ITEMS } from '../demo-data.js';

	let selected = $state(RADIO_ITEMS.findIndex((item) => item.value === RADIO_DEFAULT));
</script>

<div class="w-full max-w-[220px]">
	<RadioGroup selectedIndex={selected}>
		{#each RADIO_ITEMS as item, i (item.value)}
			<RadioItem
				index={i}
				label={item.label}
				selected={selected === i}
				onSelect={() => (selected = i)}
			/>
		{/each}
	</RadioGroup>
</div>
