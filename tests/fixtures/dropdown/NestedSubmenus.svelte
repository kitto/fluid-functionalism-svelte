<!-- Fixture for tests/dropdown-submenu.test.ts: upstream's `Menu` in "nested submenus". -->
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
		depth,
		onMoveTo,
		onArchive,
		onPick,
	}: {
		depth: 0 | 1 | 2;
		onMoveTo: () => void;
		onArchive: () => void;
		onPick: (label: string) => void;
	} = $props();
</script>

<DropdownMenu defaultOpen>
	<DropdownTrigger>Open</DropdownTrigger>
	<DropdownContent>
		<MenuItem index={0} label="Rename" onSelect={() => {}} />
		<DropdownSub open={depth >= 1} onOpenChange={() => {}}>
			<DropdownSubTrigger index={1} label="Move to" onclick={onMoveTo} />
			<DropdownSubContent>
				<MenuItem index={0} label="Inbox" onSelect={() => {}} />
				<DropdownSub open={depth >= 2} onOpenChange={() => {}}>
					<DropdownSubTrigger index={1} label="Archive" onclick={onArchive} />
					<DropdownSubContent>
						<MenuItem index={0} label="2025" onSelect={() => onPick('2025')} />
						<MenuItem index={1} label="2026" onSelect={() => onPick('2026')} />
					</DropdownSubContent>
				</DropdownSub>
			</DropdownSubContent>
		</DropdownSub>
	</DropdownContent>
</DropdownMenu>
