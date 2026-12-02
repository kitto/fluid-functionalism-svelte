<!-- Fixture for tests/dropdown-keyboard.test.ts: upstream's `setup(kind)` popup. -->
<script lang="ts">
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';

	let {
		kind,
		onSelect,
	}: { kind: 'action' | 'radio' | 'checkbox'; onSelect: (index: number) => void } = $props();

	const labels = ['Teamspaces', 'Recents', 'Favorites'];
</script>

<DropdownMenu defaultOpen>
	<DropdownTrigger>Open</DropdownTrigger>
	<DropdownContent
		checkedIndex={kind === 'radio' ? 0 : undefined}
		checkedIndices={kind === 'checkbox' ? [0] : undefined}
	>
		{#each labels as label, index (label)}
			<MenuItem
				{index}
				{label}
				checked={kind === 'action' ? undefined : index === 0}
				onSelect={() => onSelect(index)}
			/>
		{/each}
	</DropdownContent>
</DropdownMenu>
