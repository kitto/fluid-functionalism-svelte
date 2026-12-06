<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (WeekdayCell) -->
<script lang="ts">
	// The weekday row's height is rounded to whole pixels: the hover layers are
	// placed from offsetTop, which rounds, so a fractional row (36 x 0.8 = 28.8)
	// would set them a fraction of a pixel off every day below it. Browsers
	// without CSS round() keep the plain calc() height.
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { typeClass } from '#lib/size-context/index.js';
	import { useCalendarContext } from './calendar.js';

	let {
		children,
		class: className,
		label,
	}: {
		children?: Snippet;
		class?: string;
		/** The full weekday name: makes the cell the grid's column header. */
		label?: string;
	} = $props();
	const cal = useCalendarContext();
</script>

<span
	role={label ? 'columnheader' : undefined}
	aria-label={label}
	class={cn(
		'flex h-[calc(var(--cell-size)*0.8)] items-center justify-center text-muted-foreground supports-[width:round(1px,1px)]:h-[round(down,calc(var(--cell-size)*0.8),1px)]',
		cal.fill ? 'min-w-0 flex-1' : 'w-[var(--cell-size)]',
		typeClass('caption', cal.compact ? 'compact' : 'default'),
		className,
	)}
>
	{@render children?.()}
</span>
