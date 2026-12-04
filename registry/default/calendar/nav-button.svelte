<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (NavButton) -->
<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { useDayPicker } from '#lib/day-picker/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { cn } from '#lib/utils.js';
	import { useCalendarContext } from './calendar.js';

	let { direction }: { direction: 'previous' | 'next' } = $props();
	const cal = useCalendarContext();
	const dayPicker = useDayPicker();
	const icons = useIcons();
	const Chevron = $derived(icons['chevron-right']);
	const target = $derived(
		direction === 'previous' ? dayPicker.previousMonth : dayPicker.nextMonth,
	);
	const label = $derived(
		direction === 'previous'
			? dayPicker.labels.labelPrevious(dayPicker.previousMonth)
			: dayPicker.labels.labelNext(dayPicker.nextMonth),
	);
	const tooltip = $derived(direction === 'previous' ? 'Previous month' : 'Next month');
	const flip = $derived((direction === 'previous') !== (dayPicker.dayPickerProps.dir === 'rtl'));
	// Stacked months page up and down, so the chevrons point that way.
	const stacked = $derived(cal.numberOfMonths > 1 && cal.orientation === 'vertical');
</script>

<Tooltip content={tooltip}>
	{#snippet children(tooltipProps)}
		<!-- A day's size (a filled column caps at the cell size, like the days),
		     so the chevrons line up with the dates in every configuration. The
		     pair shares one fluid hover highlight, so each button's own hover
		     fill stays off; the press feedback is kept. -->
		<Button
			{...tooltipProps}
			type="button"
			variant="ghost"
			size="icon-compact"
			aria-label={label}
			aria-disabled={target ? undefined : true}
			data-calendar-nav={direction}
			disabled={!target}
			onclick={() => {
				if (!target) return;
				dayPicker.goToMonth(target);
				if (direction === 'previous') dayPicker.dayPickerProps.onPrevClick?.(target);
				else dayPicker.dayPickerProps.onNextClick?.(target);
			}}
			class="relative z-[1] !size-[min(var(--calendar-col,var(--cell-size)),var(--cell-size))] group-hover:[&>span:first-child]:!bg-transparent group-hover:[&>span:first-child]:!shadow-none"
		>
			<Chevron
				size={16}
				class={cn(
					stacked
						? direction === 'previous'
							? '-rotate-90'
							: 'rotate-90'
						: flip && 'rotate-180',
				)}
			/>
		</Button>
	{/snippet}
</Tooltip>
