<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 6c7bfa59 (FullName, internal) -->
<script lang="ts">
	// The full name of a crumb whose label is cut, in a tooltip under it. It
	// stays closed while the name fits and while the crumb's own menu is open,
	// so it never stacks on the menu.
	// Svelte: a crumb's text can arrive after it mounts (read from its children), so the
	// tooltip is always there and stays closed without text, where upstream leaves it out;
	// swapping it in would remount the crumb.
	import type { Snippet } from 'svelte';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';

	let {
		text,
		cut,
		menuOpen = false,
		crumb,
	}: {
		text: string | undefined;
		cut: boolean;
		menuOpen?: boolean;
		crumb: Snippet<[Record<string, unknown>]>;
	} = $props();
</script>

<Tooltip
	content={text ?? ''}
	side="bottom"
	forceOpen={text && cut && !menuOpen ? undefined : false}
>
	{#snippet children(props)}{@render crumb(props)}{/snippet}
</Tooltip>
