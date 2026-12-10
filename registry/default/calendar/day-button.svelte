<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ d26eb157 (DayButton) -->
<script lang="ts">
	import type { DayButtonProps } from '#lib/day-picker/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { typeClass } from '#lib/size-context/index.js';
	import { cn } from '#lib/utils.js';
	import {
		INDEX_ATTR,
		INERT_ATTR,
		dayNumber,
		useCalendarContext,
		useGridContext,
	} from './calendar.js';

	let { day, modifiers, class: className, style, children, ...props }: DayButtonProps = $props();
	const cal = useCalendarContext();
	const grid = useGridContext();
	let ref = $state<HTMLButtonElement | null>(null);

	// DayPicker moves focus by flagging the day; the button takes it.
	// Svelte: a month sliding out is a static copy of the panel (see weeks.svelte), so every
	// live day button is present.
	$effect(() => {
		if (modifiers.focused) ref?.focus();
	});

	const n = $derived(dayNumber(day.date));
	const index = $derived(n - grid.gridStart);
	const outside = $derived(day.outside);
	// Outside days and a grid sliding out stay out of the hover scope.
	// Svelte: read through `outside` and `n`, so a new `day` object for the same day (DayPicker
	// rebuilds them when its props change) doesn't re-register the button: that remeasures,
	// and the highlight blinks out for a frame. A button that now shows another date does
	// re-register, as upstream's month change mounts new buttons.
	useRegisterFluidHoverItem(
		() => (!outside ? grid.registerItem : undefined),
		() => (void n, index),
		() => ref,
	);

	const band = $derived(grid.band);
	const isEnd = $derived(
		cal.mode === 'single'
			? cal.selectedDay === n
			: (!!cal.range?.from && dayNumber(cal.range.from) === n) ||
					(!!cal.range?.to && !cal.picking && dayNumber(cal.range.to) === n),
	);
	const isPreviewEnd = $derived(
		cal.picking && grid.previewEnd === n && !(cal.range?.from && dayNumber(cal.range.from) === n),
	);
	const inMiddle = $derived(!!band && n > band.from && n < band.to);
	const booked = $derived(!!modifiers.booked);
	const unavailable = $derived(!!modifiers.disabled);
	const compact = $derived(cal.compact);
	// Optional content under the number (a price). Outside days skip it.
	// Memoized per day: the grid re-renders every day on each pointer move
	// while a range is picked, and the caller's function needn't run then.
	// Svelte: a $derived over the function, the day number and outside, as upstream's useMemo.
	const dayDetail = $derived(cal.dayDetail);
	const detail = $derived.by(() => {
		void n;
		const date = day.date;
		return !outside && dayDetail ? dayDetail(date) : null;
	});
	const hasDetail = $derived(
		detail !== null && detail !== undefined && detail !== false && detail !== '',
	);
	// Read after the date, whatever the detail is (text or a styled node).
	const detailId = $props.id();
</script>

<button
	bind:this={ref}
	{...props}
	aria-describedby={hasDetail ? detailId : undefined}
	{...{ [INDEX_ATTR]: day.outside ? undefined : index }}
	{...unavailable ? { [INERT_ATTR]: '' } : {}}
	data-selected={isEnd || undefined}
	data-range-middle={inMiddle || undefined}
	data-booked={booked || undefined}
	data-unavailable={unavailable || undefined}
	data-preview-end={isPreviewEnd || undefined}
	class={cn(
		'relative z-[2] flex items-center justify-center p-0 outline-none select-none tabular-nums',
		hasDetail && 'flex-col gap-2',
		// While a range end is being picked the fill is the gliding
		// highlight's: cells only swap their number's color, faded over the
		// highlight's arrival so the number never shows on the wrong fill.
		cal.picking
			? 'transition-[color] duration-80'
			: grid.committedEnd === n
				? // The click that commits the end takes over the highlight's
					// fill in the same frame: a fade would flash an empty cell.
					'transition-none'
				: 'transition-[color,background-color,font-variation-settings] duration-80',
		cal.fill ? 'aspect-square h-full max-w-full' : 'size-[var(--cell-size)]',
		cal.pill ? 'rounded-full' : cal.sharp ? 'rounded-[1px]' : 'rounded-lg',
		typeClass('body', compact ? 'compact' : 'default'),
		isEnd
			? 'bg-foreground text-background'
			: isPreviewEnd
				? 'cursor-pointer text-background'
				: unavailable
					? cn('cursor-default text-muted-foreground opacity-50', booked && 'line-through')
					: day.outside
						? 'cursor-pointer text-muted-foreground opacity-60'
						: 'cursor-pointer text-foreground',
		className,
	)}
	style={`${style ? `${style}; ` : ''}font-variation-settings: ${
		// Selection never changes weight; only today is semibold.
		modifiers.today ? fontWeights.semibold : fontWeights.normal
	}`}
>
	<span class="[text-box:trim-both_cap_alphabetic]">{@render children?.()}</span>
	{#if hasDetail}
		<span
			id={detailId}
			data-slot="calendar-day-detail"
			class={cn(
				'whitespace-nowrap [text-box:trim-both_cap_alphabetic]',
				typeClass('caption', compact ? 'compact' : 'default'),
				// Quieter than the number. On a filled day it takes the fill's
				// text color with the number, overriding any color the caller
				// gave it, so a colored price never vanishes on the fill.
				isEnd || isPreviewEnd ? '[&_*]:!text-current' : !unavailable && 'text-muted-foreground',
			)}
			style={`font-variation-settings: ${fontWeights.normal}`}
		>
			{#if cal.dayDetailContent && detail}{@render cal.dayDetailContent(
					detail,
					day.date,
				)}{:else}{detail}{/if}
		</span>
	{/if}
	<!-- With a detail under it, today is marked by its weight alone. -->
	{#if modifiers.today && !hasDetail}
		<span
			aria-hidden="true"
			data-slot="calendar-today-dot"
			class="absolute bottom-[14%] left-1/2 size-1 -translate-x-1/2 rounded-full bg-current"
		></span>
	{/if}
</button>
