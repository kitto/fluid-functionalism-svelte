<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (WeekNumber) -->
<script lang="ts">
	import type { WeekNumberProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';
	import { typeClass } from '#lib/size-context/index.js';
	import { INERT_ATTR, useCalendarContext } from './calendar.js';

	let { class: className, style, children, ...props }: WeekNumberProps = $props();
	const cal = useCalendarContext();
</script>

<div
	role="rowheader"
	aria-label={props['aria-label']}
	{...{ [INERT_ATTR]: '' }}
	class={cn(
		'flex w-[calc(var(--cell-size)*0.75)] shrink-0 items-center justify-center tabular-nums text-muted-foreground opacity-60',
		cal.fill ? 'max-h-[var(--cell-size)]' : 'h-[var(--cell-size)]',
		typeClass('caption', cal.compact ? 'compact' : 'default'),
		className,
	)}
	{style}
>
	{@render children?.()}
</div>
