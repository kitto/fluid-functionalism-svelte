<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (Day) -->
<script lang="ts">
	/**
	 * One gridcell. Draws its slice of the range band: from its center to the
	 * edge facing the rest of the range, full width in the middle. Where a week
	 * row (or a month, when outside days are hidden) ends, the band gets 2px
	 * corners, and 0 on any corner whose row above or below continues the band
	 * at that edge, so stacked rows read as one block.
	 */
	import type { DayProps } from '#lib/day-picker/index.js';
	import { motion } from '#lib/motion/index.js';
	import { spring } from '#lib/springs.js';
	import { cn } from '#lib/utils.js';
	import {
		addDays,
		dayNumber,
		useCalendarContext,
		useGridContext,
		useMonthContext,
	} from './calendar.js';

	let { day, modifiers, class: className, style, children, ...props }: DayProps = $props();
	const cal = useCalendarContext();
	const grid = useGridContext();
	const month = useMonthContext();
	const n = $derived(dayNumber(day.date));
	const visible = $derived(!modifiers.hidden);
	const nextDay = $derived(addDays(day.date, 1));
	const lastOfMonth = $derived(nextDay.getMonth() !== day.date.getMonth());
	const firstOfMonth = $derived(day.date.getDate() === 1);

	// Whether the day `m` is drawn in this grid with band reaching its left or
	// right edge: the row above or below then touches this corner.
	const weeks = $derived(month?.calendarMonth.weeks);
	const gridFirst = $derived(weeks?.[0]?.days[0] ? dayNumber(weeks[0].days[0].date) : n);
	const lastWeek = $derived(weeks?.[weeks.length - 1]?.days);
	const gridLast = $derived(
		lastWeek?.length ? dayNumber(lastWeek[lastWeek.length - 1].date) : n,
	);
	// The column, read off the grid itself: every week row starts on the
	// week's first day (outside days included, hidden or not), whatever
	// weekStartsOn, locale or ISO numbering decided that day is.
	const weekday = $derived((((n - gridFirst) % 7) + 7) % 7);
	const drawn = (m: number) => {
		if (m < gridFirst || m > gridLast) return false;
		if (!cal.outsideHidden || !month) return true;
		const d = addDays(day.date, m - n);
		return d.getMonth() === month.calendarMonth.date.getMonth();
	};
	const corner = (edge: boolean, touching: boolean) => (edge && !touching ? '2px' : 0);
	// This cell's slice of a band (the live one, or a fading ghost), or null.
	// Svelte: a CSS declaration string, for React's style object.
	const slice = (band: { from: number; to: number } | null): string | null => {
		if (!band || !visible || band.from === band.to || n < band.from || n > band.to) return null;
		const edgeLeft = n > band.from && (weekday === 0 || (firstOfMonth && cal.outsideHidden));
		const edgeRight = n < band.to && (weekday === 6 || (lastOfMonth && cal.outsideHidden));
		const atLeft = (m: number) => drawn(m) && m > band.from && m <= band.to;
		const atRight = (m: number) => drawn(m) && m >= band.from && m < band.to;
		const px = (v: string | number) => (v === 0 ? '0px' : v);
		return [
			`left: ${n > band.from ? '0px' : '50%'}`,
			`right: ${n < band.to ? '0px' : '50%'}`,
			`border-top-left-radius: ${px(corner(edgeLeft, atLeft(n - 7)))}`,
			`border-bottom-left-radius: ${px(corner(edgeLeft, atLeft(n + 7)))}`,
			`border-top-right-radius: ${px(corner(edgeRight, atRight(n - 7)))}`,
			`border-bottom-right-radius: ${px(corner(edgeRight, atRight(n + 7)))}`,
		].join('; ');
	};
	const bandSlice = $derived(slice(grid.band));
	const ghost = $derived(grid.ghost);
	const ghostSlice = $derived(slice(ghost));
	const ghostEnd = $derived(!!ghost && visible && (n === ghost.from || n === ghost.to));
</script>

<div
	role="gridcell"
	aria-selected={props['aria-selected']}
	aria-label={props['aria-label']}
	data-day={props['data-day']}
	data-today={modifiers.today || undefined}
	data-outside={day.outside || undefined}
	data-hidden={modifiers.hidden || undefined}
	class={cn(
		'relative flex items-center justify-center p-0',
		cal.fill ? 'aspect-square max-h-[var(--cell-size)] min-w-0 flex-1' : 'size-[var(--cell-size)]',
		className,
	)}
	{style}
>
	<!-- The range a new pick replaced: its band slice and filled ends fade
	     out together on the moderate exit, under everything live. Its own
	     presence scope: the month panel's initial={false} would otherwise
	     skip the starting opacity and mount it already faded. -->
	{#if ghost && (ghostSlice || ghostEnd)}
		{#key ghost.id}
			<span
				aria-hidden="true"
				data-slot="calendar-range-ghost"
				class="pointer-events-none absolute inset-0 flex items-center justify-center"
				{@attach motion(() => ({
					initial: { opacity: 1 },
					animate: { opacity: 0 },
					transition: spring.moderate.exit,
				}))}
			>
				{#if ghostSlice}<span class="absolute inset-y-0 bg-hover" style={ghostSlice}></span>{/if}
				{#if ghostEnd}
					<span
						class={cn(
							'relative bg-foreground',
							cal.fill ? 'aspect-square h-full max-w-full' : 'size-[var(--cell-size)]',
							cal.pill ? 'rounded-full' : cal.sharp ? 'rounded-[1px]' : 'rounded-lg',
						)}
					></span>
				{/if}
			</span>
		{/key}
	{/if}
	{#if bandSlice}
		<!-- The hover fill: a long band reads heavier than a small one, so it
		     takes the lightest token; the highlight over it stacks a step up. -->
		<span
			aria-hidden="true"
			data-slot="calendar-range-band"
			class="pointer-events-none absolute inset-y-0 bg-hover"
			style={bandSlice}
		></span>
	{/if}
	{@render children?.()}
</div>
