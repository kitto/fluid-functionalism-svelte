<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/key-cap.tsx @ 6c7bfa59 (KeyCap) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { cap, isGlyph, tones } from './key-cap.js';

	export interface KeyCapProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
		tone?: keyof typeof tones;
		/** Svelte: a string can be checked for glyphs, a snippet cannot (see DIVERGENCES.md). */
		children?: Snippet | string;
		ref?: HTMLElement | null;
	}

	/** One key. */
	let {
		tone = 'default',
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: KeyCapProps = $props();
</script>

<kbd
	bind:this={ref}
	class={cn(cap, tones[tone], isGlyph(children) && 'font-sans', className)}
	{...props}
>
	{#if typeof children === 'string'}{children}{:else}{@render children?.()}{/if}
</kbd>
