<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ d26eb157 (CommandMenuEmpty) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	export interface CommandMenuEmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		children?: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useCommandMenu } from './command-menu.svelte.js';

	// ---------------------------------------------------------------------------
	// CommandMenuEmpty — shown in place of the rows when nothing matches.
	// ---------------------------------------------------------------------------

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CommandMenuEmptyProps = $props();

	const ctx = useCommandMenu();
	const sizeClasses = useSize();
</script>

{#if ctx.rows.length === 0}
	<div
		bind:this={ref}
		role="status"
		aria-live="polite"
		data-slot="command-menu-empty"
		class={cn('px-3 py-6 text-center text-muted-foreground', sizeClasses.text, className)}
		{...props}
	>
		{@render children?.()}
	</div>
{/if}
