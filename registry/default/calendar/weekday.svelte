<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ d26eb157 (Weekday) -->
<script lang="ts">
	import type { WeekdayProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';
	import { typeClass } from '#lib/size-context/index.js';
	import { useCalendarContext } from './calendar.js';

	let { class: className, style, children, ...props }: WeekdayProps = $props();
	const cal = useCalendarContext();
</script>

<div
	role="columnheader"
	class={cn(
		'flex h-[calc(var(--cell-size)*0.8)] items-center justify-center text-muted-foreground supports-[width:round(1px,1px)]:h-[round(down,calc(var(--cell-size)*0.8),1px)]',
		cal.fill ? 'min-w-0 flex-1' : 'w-[var(--cell-size)]',
		typeClass('caption', cal.compact ? 'compact' : 'default'),
		className,
	)}
	{style}
	aria-label={props['aria-label']}
>
	{@render children?.()}
</div>
