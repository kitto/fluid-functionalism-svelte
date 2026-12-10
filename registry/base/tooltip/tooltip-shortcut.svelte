<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ d26eb157 (TooltipShortcut) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { KeyCaps } from '#lib/key-cap/index.js';

	/** A keystroke in the bubble's inverted colors, one cap per key. Negative
	 *  margins keep the caps out of the row's height, so they never make a
	 *  bubble taller. */
	let {
		children,
		class: className,
	}: {
		/** Svelte: the keys, as upstream's string children. */
		children: string | readonly string[];
		class?: string;
	} = $props();
</script>

<KeyCaps keys={children} tone="inverted" class={cn('-my-[5px]', className)} />
