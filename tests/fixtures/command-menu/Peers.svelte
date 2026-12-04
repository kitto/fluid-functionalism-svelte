<!-- Fixture for tests/command-menu.test.ts: the peers upstream renders inline in its shortcut test. -->
<script lang="ts">
	import { CommandMenuDialog } from '#lib/components/ui/command-menu/index.js';
	import Menu from './Menu.svelte';
	import Scoped from './Scoped.svelte';

	let { root, demo }: { root: (open: boolean) => void; demo: (open: boolean) => void } = $props();
</script>

<CommandMenuDialog open={false} onOpenChange={root}>
	<Menu />
</CommandMenuDialog>
<button>outside</button>
<Scoped onOpenChange={demo} />
