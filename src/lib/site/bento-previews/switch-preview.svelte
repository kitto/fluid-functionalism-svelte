<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (SwitchPreview) -->
<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { SWITCH_ITEMS } from '../demo-data.js';

	const on = new SvelteSet<string>(
		SWITCH_ITEMS.filter((item) => item.initial).map((item) => item.id),
	);
</script>

<div class="flex flex-col gap-3">
	{#each SWITCH_ITEMS as item (item.id)}
		<Switch
			label={item.label}
			checked={on.has(item.id)}
			onToggle={() => {
				if (on.has(item.id)) on.delete(item.id);
				else on.add(item.id);
			}}
		/>
	{/each}
</div>
