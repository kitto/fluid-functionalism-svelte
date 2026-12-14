<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ d26eb157 (CommandMenuPlatform) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setPlatformContext } from './command-menu.svelte.js';

	/** Tells the server render which glyphs to draw, so caps paint as ⌘ or Ctrl
	 *  from the first frame instead of swapping (and changing width) after
	 *  hydration. Derive `mac` from the request's `Sec-CH-UA-Platform` or
	 *  User-Agent header. */
	let { mac, children }: { mac: boolean; children: Snippet } = $props();

	setPlatformContext({
		get mac() {
			return mac;
		},
	});
</script>

{@render children()}
