<!-- Ported from mickadesign/fluid-functionalism lib/base-context.tsx @ 6c7bfa59 (BaseProvider) -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { setBaseContext, type Base } from './base-context.svelte.js';

	// Wraps the app and provides the currently selected primitive flavour. Default: "base".
	let { children, defaultBase = 'base' }: { children: Snippet; defaultBase?: Base } = $props();
	let base = $state<Base>(untrack(() => defaultBase));
	setBaseContext({
		get base() {
			return base;
		},
		setBase: (b: Base) => {
			base = b;
		},
	});
</script>

{@render children()}
