<!-- Fixture for tests/command-menu.test.ts: the menu upstream renders inline in its footer test. -->
<script lang="ts">
	import {
		CommandMenu,
		CommandMenuInput,
		CommandMenuList,
		CommandMenuFooter,
		type CommandMenuItemData,
	} from '#lib/components/ui/command-menu/index.js';

	let { items }: { items: CommandMenuItemData[] } = $props();
</script>

<CommandMenu {items}>
	<CommandMenuInput />
	<CommandMenuList />
	<CommandMenuFooter />
</CommandMenu>
