<!-- Fixture for tests/command-menu.test.ts: the menus upstream renders inline in its tab tests. -->
<script lang="ts">
	import {
		CommandMenu,
		CommandMenuInput,
		CommandMenuTabs,
		CommandMenuList,
		CommandMenuFooter,
		type CommandMenuTab,
	} from '#lib/components/ui/command-menu/index.js';
	import { ITEMS } from './items.js';

	let {
		tabs,
		onValueChange,
		footer = false,
	}: {
		tabs: CommandMenuTab[];
		onValueChange: (value: string) => void;
		footer?: boolean;
	} = $props();
</script>

<CommandMenu items={ITEMS}>
	<CommandMenuInput />
	<CommandMenuTabs {tabs} value="all" {onValueChange} />
	<CommandMenuList />
	{#if footer}
		<CommandMenuFooter />
	{/if}
</CommandMenu>
