<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenuFilters) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	export interface CommandMenuFiltersProps extends Omit<
		HTMLAttributes<HTMLDivElement>,
		'children'
	> {
		children?: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { useTabsRow } from './command-menu.svelte.js';

	// ---------------------------------------------------------------------------
	// CommandMenuFilters — a borderless bar under the field for compact controls
	// (borderless Selects, ghost Buttons). Nothing frames it: the controls sit
	// on the panel's own surface and the list's divider closes the header.
	// ---------------------------------------------------------------------------

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CommandMenuFiltersProps = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	// Inside a tab row the bar hugs its controls; on its own it is a row of
	// the header, with the header's inset and wrapping room.
	const inTabsRow = useTabsRow();
</script>

<div
	bind:this={ref}
	data-slot="command-menu-filters"
	class={cn(
		'flex shrink-0 items-center gap-1',
		// Controls hug their content: a Select trigger drops the field
		// width it keeps in forms.
		'[&_[role=combobox]]:w-auto [&_[role=combobox]]:min-w-0',
		!inTabsRow && 'flex-wrap',
		!inTabsRow && (compact ? 'px-2 pb-1.5' : 'px-2.5 pb-2'),
		className,
	)}
	{...props}
>
	<SizeProvider size="compact">{@render children?.()}</SizeProvider>
</div>
