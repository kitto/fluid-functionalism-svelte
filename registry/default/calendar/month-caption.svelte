<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ d26eb157 (MonthCaption) -->
<script lang="ts">
	import { presenceGroup, presenceList } from '#lib/motion/index.js';
	import { omit } from '#lib/omit.js';
	import { useDayPicker, type MonthCaptionProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';
	import {
		INERT_ATTR,
		captionFade,
		oneUpCaptionFade,
		useCalendarContext,
		useGridContext,
	} from './calendar.js';
	import CaptionText from './caption-text.svelte';
	import NavGroup from './nav-group.svelte';

	let {
		calendarMonth,
		displayIndex,
		class: className,
		style,
		...props
	}: MonthCaptionProps = $props();
	const cal = useCalendarContext();
	const dayPicker = useDayPicker();
	const grid = useGridContext();
	const last = $derived(displayIndex === cal.numberOfMonths - 1);
	const first = $derived(displayIndex === 0);
	const twoUp = $derived(cal.numberOfMonths > 1 && cal.orientation === 'horizontal');
	// One month sliding a full stride: the title passes under the chevrons.
	const oneUp = $derived(cal.numberOfMonths === 1 && grid.stride !== null);
	const hideNav = $derived(cal.navHidden);

	// Single month and stacked months: caption left, both chevrons right of
	// the first caption. Side by side: captions centered, previous at the far
	// left, next at the far right.
	const navStart = $derived<('previous' | 'next')[]>(
		!hideNav && twoUp && first ? ['previous'] : [],
	);
	const stackedLayout = $derived(cal.numberOfMonths > 1 && cal.orientation === 'vertical');
	const navEnd = $derived<('previous' | 'next')[]>(
		hideNav || stackedLayout
			? []
			: twoUp
				? last
					? ['next']
					: []
				: first
					? ['previous', 'next']
					: [],
	);
	const key = $derived(calendarMonth.date.getTime());
	const offset = $derived(grid.reduceMotion ? 0 : 10);
	const text = $derived(
		dayPicker.formatters.formatCaption(
			calendarMonth.date,
			calendarMonth.weeks[0]?.days[0]?.dateLib.options,
			calendarMonth.weeks[0]?.days[0]?.dateLib,
		),
	);

	// AnimatePresence initial={false}, keyed on the month.
	const group = presenceGroup();
	const items = presenceList(() => key);
</script>

{#snippet caption()}
	<!-- No clip: the label is trimmed to cap height, so a clip would shave its
	     ascenders and round overshoots; the 10px slide fades in and out anyway. -->
	<span class="relative inline-grid" {@attach group.attach}>
		{#each items.entries as entry (entry.key)}
			<CaptionText
				monthTime={entry.key}
				present={entry.present}
				compact={cal.compact}
				{offset}
				stride={grid.stride}
				centered={twoUp}
				{text}
				initial={group.initial}
				onExitComplete={() => items.done(entry.key)}
			/>
		{/each}
	</span>
{/snippet}

<div
	data-slot="calendar-caption"
	{...{ [INERT_ATTR]: '' }}
	class={cn(
		'relative flex h-[var(--cell-size)] items-center gap-1',
		twoUp ? 'justify-center' : 'justify-between pl-2',
		// With week numbers, the title belongs to the days: it starts at the
		// Monday column (centered over the 7 days, side by side).
		cal.showWeekNumber &&
			(twoUp ? 'pl-[calc(var(--cell-size)*0.75)]' : 'pl-[calc(var(--cell-size)*0.75+0.5rem)]'),
		'mb-1',
		className,
	)}
	{style}
	{...omit(props as Record<string, unknown>, ['children'])}
>
	{#if twoUp}
		<div
			class={cn(
				'absolute top-1/2 -translate-y-1/2',
				cal.showWeekNumber ? 'left-[calc(var(--cell-size)*0.75)]' : 'left-0',
			)}
		>
			{#if navStart.length > 0}<NavGroup buttons={navStart} />{/if}
		</div>
	{/if}
	{#if twoUp && grid.stride !== null}
		<!-- Side by side, captions slide a whole stride. This layer reaches over
		     the neighbouring month (so the incoming caption isn't cut at the
		     gap) and fades out on the chevron's side, like a scroll fade:
		     clear under the chevron, then a 24px ramp, so no title ever slides
		     under it. -->
		{@const mask = captionFade(first ? 'right' : 'left', cal.showWeekNumber)}
		<div
			class="pointer-events-none absolute inset-y-0"
			style={`left: ${first ? 0 : -grid.stride}px; right: ${last ? 0 : -grid.stride}px; mask-image: ${mask}; -webkit-mask-image: ${mask}`}
		>
			<div
				class="absolute inset-y-0 flex items-center justify-center"
				style={`left: ${first ? 0 : grid.stride}px; right: ${last ? 0 : grid.stride}px`}
			>
				{@render caption()}
			</div>
		</div>
	{:else if oneUp}
		<!-- One month: the title slides a whole stride too. The layer reaches a
		     stride past both sides (the strip fades the far edges) and is clear
		     under the chevron pair, then ramps in over 24px, so the title never
		     slides under the chevrons. -->
		{@const stride = grid.stride!}
		{@const mask = oneUpCaptionFade(stride, hideNav)}
		<div
			class="pointer-events-none absolute inset-y-0"
			style={`left: ${-stride}px; right: ${-stride}px; mask-image: ${mask}; -webkit-mask-image: ${mask}`}
		>
			<div
				class={cn(
					'absolute inset-y-0 flex items-center',
					cal.showWeekNumber ? 'pl-[calc(var(--cell-size)*0.75+0.5rem)]' : 'pl-2',
				)}
				style={`left: ${stride}px; right: ${stride}px`}
			>
				{@render caption()}
			</div>
		</div>
		<span aria-hidden="true" class="flex-1"></span>
	{:else}
		{@render caption()}
	{/if}
	{#if twoUp}
		<div class="absolute right-0 top-1/2 -translate-y-1/2">
			{#if navEnd.length > 0}<NavGroup buttons={navEnd} />{/if}
		</div>
	{:else if navEnd.length > 0}
		<NavGroup buttons={navEnd} />
	{/if}
</div>
