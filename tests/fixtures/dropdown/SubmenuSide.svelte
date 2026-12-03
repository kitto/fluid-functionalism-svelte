<!-- Fixture for tests/dropdown-submenu.test.ts: upstream's "submenu side" tree. -->
<script lang="ts">
	import { DirectionProvider } from '@mattpilott/base-ui-svelte/direction-provider';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
		DropdownSub,
		DropdownSubTrigger,
		DropdownSubContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';

	let { dir }: { dir: 'ltr' | 'rtl' } = $props();
</script>

<DirectionProvider direction={dir}>
	<DropdownMenu defaultOpen>
		<DropdownTrigger>Open</DropdownTrigger>
		<DropdownContent>
			<DropdownSub defaultOpen>
				<DropdownSubTrigger index={0} label="Move to" />
				<DropdownSubContent>
					<MenuItem index={0} label="Inbox" onSelect={() => {}} />
				</DropdownSubContent>
			</DropdownSub>
		</DropdownContent>
	</DropdownMenu>
</DirectionProvider>
