<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (Calendar) -->
<script lang="ts">
	import {
		DayPicker,
		labelDayButton,
		type CustomComponents,
		type DateRange,
		type DayPickerProps,
		type Formatters,
		type Labels,
		type Modifiers,
	} from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		CALENDAR_PAD,
		MONTH_GAP,
		WEEK_COL_RATIO,
		dayNumber,
		resolveDayMatchers,
		resolveWeekNumbering,
		setCalendarContext,
		type CalendarBaseProps,
		type CalendarProps,
		type CalendarRangeProps,
	} from './calendar.js';
	import Root from './calendar-root.svelte';
	import Months from './calendar-months.svelte';
	import Month from './calendar-month.svelte';
	import MonthCaption from './month-caption.svelte';
	import MonthGrid from './month-grid.svelte';
	import Weekdays from './weekdays.svelte';
	import Weekday from './weekday.svelte';
	import WeekNumberHeader from './week-number-header.svelte';
	import Weeks from './weeks.svelte';
	import Week from './week.svelte';
	import WeekNumber from './week-number.svelte';
	import Day from './day.svelte';
	import DayButton from './day-button.svelte';

	const components: Partial<CustomComponents> = {
		Root,
		Months,
		Month,
		MonthCaption,
		MonthGrid,
		Weekdays,
		Weekday,
		WeekNumberHeader,
		Weeks,
		Week,
		WeekNumber,
		Day,
		DayButton,
	};

	let {
		mode = 'single',
		selected = $bindable(),
		onSelect,
		booked,
		available,
		disabled,
		numberOfMonths = 1,
		orientation = 'auto',
		cellSize: cellSizeProp,
		dayDetail,
		dayDetailContent,
		fill = false,
		showOutsideDays: showOutsideDaysProp,
		size,
		showWeekNumber,
		weekStartsOn,
		ISOWeek: ISOWeekProp,
		labels: labelsProp,
		formatters: formattersProp,
		class: className,
		style,
		autoFocus,
		required,
		min,
		max,
		...rest
	}: CalendarProps & Pick<CalendarRangeProps, 'min' | 'max'> = $props();

	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const shape = useShape();

	// "Today" depends on the clock's time zone: a server in UTC and a viewer west
	// of it sit on different days for part of every day. Marking the server's
	// day in the HTML and the viewer's in the browser fails hydration, and React
	// then re-renders the whole page. So until hydration ends both sides read
	// today in UTC, then the viewer's own day takes over. Keys are numbers
	// (yyyymmdd) so the store snapshot stays stable between reads.
	// Svelte: the UTC key until the first effect, then the viewer's own day.
	function localDayKey() {
		const d = new Date();
		return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
	}
	function utcDayKey() {
		const d = new Date();
		return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
	}
	let todayKey = $state(utcDayKey());
	$effect(() => {
		todayKey = localDayKey();
	});
	const today = $derived(
		new Date(Math.floor(todayKey / 10000), (Math.floor(todayKey / 100) % 100) - 1, todayKey % 100),
	);

	const cellSize = $derived(cellSizeProp ?? (compact ? 32 : 36));
	const twoMonths = $derived(numberOfMonths > 1);
	const showOutsideDays = $derived(twoMonths ? false : (showOutsideDaysProp ?? true));

	// Controlled like DayPicker: an `onSelect` makes `selected` the source of
	// truth; without one, `selected` only seeds internal state.
	// Svelte: `selected` is bindable; without `onSelect` a pick writes it back, which is the
	// internal state when it isn't bound.
	const value = $derived(selected as Date | DateRange | undefined);
	const range = $derived(mode === 'range' ? (value as DateRange | undefined) : undefined);
	const picking = $derived(mode === 'range' && !!range?.from && !range.to);
	// The range in place before a pick started, for Escape to restore.
	let beforePick: DateRange | undefined = undefined;

	const commit = (next: Date | DateRange | undefined) => {
		if (!onSelect) selected = next as typeof selected;
		(onSelect as ((value: Date | DateRange | undefined) => void) | undefined)?.(next);
	};

	const matchers = $derived(resolveDayMatchers({ booked, available, disabled }));

	const labels = $derived<Partial<Labels>>({
		labelDayButton: (date, modifiers: Modifiers, options, dateLib) => {
			const base = labelDayButton(date, modifiers, options, dateLib);
			return modifiers.booked ? `${base}, booked` : base;
		},
		...labelsProp,
	});

	// Week numbers read like the day numbers beside them: 1, not 01.
	const formatters = $derived<Partial<Formatters>>({
		formatWeekNumber: (n: number) => String(n),
		...formattersProp,
	});

	// "auto": side by side when the container fits both months, stacked
	// otherwise. The width two months need is known from the cell size, so
	// the decision is one comparison per container resize.
	let wrapperRef = $state<HTMLDivElement | null>(null);
	let fits = $state(true);
	const neededWidth = $derived(
		(7 + (showWeekNumber ? WEEK_COL_RATIO : 0)) * cellSize * 2 + MONTH_GAP + CALENDAR_PAD * 2,
	);
	$effect(() => {
		if (orientation !== 'auto' || !twoMonths) return;
		const parent = wrapperRef?.parentElement;
		if (!parent || typeof ResizeObserver === 'undefined') return;
		const needed = neededWidth;
		const ro = new ResizeObserver(() => {
			const cs = getComputedStyle(parent);
			const width = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
			fits = width >= needed;
		});
		ro.observe(parent);
		return () => ro.disconnect();
	});
	const resolvedOrientation = $derived<'horizontal' | 'vertical'>(
		orientation === 'auto' ? (fits ? 'horizontal' : 'vertical') : orientation,
	);

	setCalendarContext({
		get compact() {
			return compact;
		},
		get fill() {
			return fill;
		},
		get pill() {
			return shape.variant === 'pill';
		},
		get sharp() {
			return shape.variant === 'sharp';
		},
		get mode() {
			return mode;
		},
		get selectedDay() {
			return mode === 'single' && value instanceof Date ? dayNumber(value) : null;
		},
		get range() {
			return range;
		},
		get picking() {
			return picking;
		},
		get disabledMatchers() {
			return matchers.disabled;
		},
		get orientation() {
			return resolvedOrientation;
		},
		get numberOfMonths() {
			return numberOfMonths;
		},
		get outsideHidden() {
			return !showOutsideDays;
		},
		get showWeekNumber() {
			return !!showWeekNumber;
		},
		get autoFocus() {
			return !!autoFocus;
		},
		get navHidden() {
			return !!rest.hideNavigation || !!rest.disableNavigation;
		},
		get dayDetail() {
			return dayDetail;
		},
		get dayDetailContent() {
			return dayDetailContent;
		},
	});

	const handleKeyDown = (e: KeyboardEvent) => {
		// Escape before the second pick puts the previous range back.
		if (e.key === 'Escape' && picking) {
			e.stopPropagation();
			commit(beforePick);
		}
	};

	const ISOWeek = $derived(resolveWeekNumbering(showWeekNumber, weekStartsOn, ISOWeekProp));

	const shared = $derived({
		...(rest as Omit<CalendarBaseProps, 'booked' | 'available' | 'disabled'>),
		today: rest.today ?? today,
		numberOfMonths,
		showOutsideDays,
		showWeekNumber,
		weekStartsOn,
		ISOWeek,
		autoFocus,
		labels,
		formatters,
		hideNavigation: true,
		disabled: matchers.disabled,
		modifiers: { ...matchers.modifiers, ...rest.modifiers },
		components: { ...components, ...rest.components },
		// bg-inherit passes the surface down to the stacked weekday row.
		class: cn('bg-inherit p-2', fill && 'w-full', className),
	});
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={wrapperRef}
	data-slot="calendar-root"
	class={cn('rounded-[inherit] bg-inherit', fill ? 'w-full' : 'w-fit')}
	style={`--cell-size: ${cellSize}px${style ? `; ${style}` : ''}`}
	onkeydown={handleKeyDown}
>
	{#if mode === 'range'}
		<DayPicker
			{...shared as Omit<DayPickerProps, 'mode'>}
			mode="range"
			selected={range}
			excludeDisabled
			resetOnSelect
			required={required as false | undefined}
			{min}
			{max}
			onSelect={(next: DateRange | undefined) => {
				if (next?.from && !next.to && !picking) beforePick = range;
				commit(next);
			}}
		/>
	{:else}
		<DayPicker
			{...shared as Omit<DayPickerProps, 'mode'>}
			mode="single"
			selected={value instanceof Date ? value : undefined}
			required={required as false | undefined}
			onSelect={(next: Date | undefined) => commit(next)}
		/>
	{/if}
</div>
