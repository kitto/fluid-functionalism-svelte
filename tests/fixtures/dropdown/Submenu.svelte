<!-- Fixture for tests/dropdown-submenu.test.ts: upstream's `Menu` in "dropdown submenu". -->
<script lang="ts">
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
		DropdownSub,
		DropdownSubTrigger,
		DropdownSubContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';

	let {
		subOpen,
		rootOpen = true,
		onTriggerClick,
		onPick,
	}: {
		subOpen: boolean;
		rootOpen?: boolean;
		onTriggerClick: () => void;
		onPick: (label: string) => void;
	} = $props();
</script>

<!-- The submenu is held open (controlled, closing ignored), so only the
     dropdown's own handling decides what the parent highlights. -->
<DropdownMenu open={rootOpen}>
	<DropdownTrigger>Open</DropdownTrigger>
	<DropdownContent>
		<MenuItem index={0} label="Rename" onSelect={() => {}} />
		<DropdownSub open={subOpen} onOpenChange={() => {}}>
			<DropdownSubTrigger index={1} label="Move to" onclick={onTriggerClick} />
			<DropdownSubContent>
				<MenuItem index={0} label="Inbox" onSelect={() => onPick('Inbox')} />
				<MenuItem index={1} label="Archive" onSelect={() => onPick('Archive')} />
			</DropdownSubContent>
		</DropdownSub>
		<MenuItem index={2} label="Delete" onSelect={() => {}} />
	</DropdownContent>
</DropdownMenu>
