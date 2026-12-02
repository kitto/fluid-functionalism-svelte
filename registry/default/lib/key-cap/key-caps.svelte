<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/key-cap.tsx @ 6c7bfa59 (KeyCaps) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import KeyCap from './key-cap.svelte';
	import { splitKeys, type tones } from './key-cap.js';

	export interface KeyCapsProps extends HTMLAttributes<HTMLElement> {
		/** A combo ("⇧⌘O", "Ctrl+K") split into one cap per key, or the keys
		 *  as an array (the form for a key with a space: ["Page Up"]). */
		keys: string | readonly string[];
		tone?: keyof typeof tones;
		ref?: HTMLElement | null;
	}

	/** A combo, one cap per key, 2px apart. */
	let { keys, tone, class: className, ref = $bindable(null), ...props }: KeyCapsProps = $props();
</script>

<span bind:this={ref} class={cn('inline-flex shrink-0 items-center gap-0.5', className)} {...props}>
	{#each typeof keys === 'string' ? splitKeys(keys) : keys as key, i (`${key}-${i}`)}
		<KeyCap {tone} children={key} />
	{/each}
</span>
