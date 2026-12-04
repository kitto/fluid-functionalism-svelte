<!-- Ported from mickadesign/fluid-functionalism app/components/site-command-menu.tsx @ 6c7bfa59 (SiteCommandMenuProvider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setSiteCommandMenuContext } from './site-command-menu.js';

	let { children }: { children: Snippet } = $props();
	let open = $state(false);
	setSiteCommandMenuContext({
		get open() {
			return open;
		},
		setOpen: (next) => {
			open = next;
		},
	});
</script>

{@render children()}
