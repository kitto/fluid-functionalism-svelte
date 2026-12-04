<!-- Fixture for tests/mobile-drawer.test.ts: a menu button that opens the drawer, which only
     reports closes. -->
<script lang="ts">
	import { MobileDrawer } from '#lib/components/ui/mobile-drawer/index.js';

	let { onClose: report }: { onClose?: () => void } = $props();
	let open = $state(false);
	const triggerRef: { current: HTMLElement | null } = { current: null };
	export const close = () => (open = false);
	export const show = () => (open = true);
</script>

<button type="button" bind:this={triggerRef.current} onclick={() => (open = true)}>Menu</button>
<input aria-label="Search" />
<MobileDrawer
	{open}
	{triggerRef}
	onClose={() => {
		open = false;
		report?.();
	}}
>
	<a href="#home">Home</a>
	<button type="button">Settings</button>
</MobileDrawer>
