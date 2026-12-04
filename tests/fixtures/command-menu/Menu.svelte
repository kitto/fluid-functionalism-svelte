<!-- Fixture for tests/command-menu.test.ts: upstream's `Menu`. -->
<script lang="ts">
	import {
		CommandMenu,
		CommandMenuInput,
		CommandMenuList,
		CommandMenuEmpty,
		type CommandMenuItemData,
	} from '#lib/components/ui/command-menu/index.js';
	import { ITEMS } from './items.js';

	let { onSelect }: { onSelect?: (item: CommandMenuItemData) => void } = $props();
</script>

<CommandMenu items={ITEMS} suggestions={['calendar']} {onSelect}>
	<CommandMenuInput />
	<CommandMenuList>
		<CommandMenuEmpty>No results.</CommandMenuEmpty>
	</CommandMenuList>
</CommandMenu>
