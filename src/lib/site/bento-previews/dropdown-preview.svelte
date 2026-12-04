<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (DropdownPreview) -->
<script lang="ts">
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { DROPDOWN_ITEMS } from '../demo-data.js';

	const icons = useIcons();
	let selected = $state<number | null>(0);
</script>

<div class="w-full max-w-[280px]">
	<Dropdown checkedIndex={selected ?? undefined}>
		{#each DROPDOWN_ITEMS as item, i (item.value)}
			<MenuItem
				index={i}
				icon={icons[item.icon]}
				label={item.label}
				checked={selected === i}
				onSelect={() => (selected = selected === i ? null : i)}
			/>
		{/each}
	</Dropdown>
</div>
