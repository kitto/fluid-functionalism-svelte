<!-- Fixture for tests/command-menu.test.ts: upstream's `Scoped`. -->
<script lang="ts">
	import { CommandMenuDialog } from '#lib/components/ui/command-menu/index.js';
	import Menu from './Menu.svelte';

	let { onOpenChange }: { onOpenChange: (open: boolean) => void } = $props();
	let scope = $state<HTMLDivElement | null>(null);
</script>

<div bind:this={scope}>
	<button>inside</button>
	<CommandMenuDialog open={false} {onOpenChange} shortcutScope={() => scope}>
		<Menu />
	</CommandMenuDialog>
</div>
