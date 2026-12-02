<!-- Fixture for tests/dropdown-keyboard.test.ts: upstream's `Searchable`. -->
<script lang="ts">
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
		DropdownSearch,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';

	let {
		onSelect,
		autoFocus,
		disabled,
	}: {
		onSelect?: (label: string) => void;
		autoFocus?: boolean;
		disabled?: string;
	} = $props();

	const labels = ['Teamspaces', 'Recents', 'Favorites'];
	let query = $state('');
</script>

<DropdownMenu defaultOpen>
	<DropdownTrigger>Open</DropdownTrigger>
	<DropdownContent>
		<DropdownSearch value={query} onValueChange={(v) => (query = v)} {autoFocus} />
		{#each labels.filter((label) => label
				.toLowerCase()
				.includes(query.toLowerCase())) as label, index (label)}
			<MenuItem {index} {label} disabled={label === disabled} onSelect={() => onSelect?.(label)} />
		{/each}
	</DropdownContent>
</DropdownMenu>
