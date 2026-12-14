<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/size-context.tsx @ d26eb157 (SizeProvider) -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { setSizeContext, sizeMap, type SizeVariant } from './size-context.js';

	let {
		children,
		size,
		defaultSize = 'default',
	}: {
		children?: Snippet;
		/** Controlled variant — pin a whole region to one size (e.g. a compact
		 *  filter bar). Overrides internal state. */
		size?: SizeVariant;
		defaultSize?: SizeVariant;
	} = $props();

	let internalSize = $state<SizeVariant>(untrack(() => defaultSize));
	const isControlled = $derived(size !== undefined);
	const resolved = $derived(size ?? internalSize);

	function setSize(next: SizeVariant) {
		if (isControlled) return;
		internalSize = next;
	}

	setSizeContext({
		get size() {
			return resolved;
		},
		setSize,
		get classes() {
			return sizeMap[resolved];
		},
	});
</script>

{@render children?.()}
