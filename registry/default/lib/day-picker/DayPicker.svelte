<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/DayPicker.tsx @ v10.0.2 (MIT, see index.ts) -->
<!--
	Svelte: the props are read through a live view (`dp`), so each part of the calendar
	follows only the props it reads, as upstream's useMemo dependency lists do. The `animate`
	prop (DayPicker's own month transition) is not ported; see DIVERGENCES.md.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import type { CalendarDay } from './classes/CalendarDay.js';
	import { DateLib, defaultLocale } from './classes/DateLib.js';
	import { createGetModifiers } from './helpers/createGetModifiers.js';
	import { getClassNamesForModifiers } from './helpers/getClassNamesForModifiers.js';
	import { getComponents } from './helpers/getComponents.js';
	import { getDataAttributes } from './helpers/getDataAttributes.js';
	import { getDefaultClassNames } from './helpers/getDefaultClassNames.js';
	import { getFormatters } from './helpers/getFormatters.js';
	import { getLabels } from './helpers/getLabels.js';
	import { getMonthOptions } from './helpers/getMonthOptions.js';
	import { getStyleForModifiers } from './helpers/getStyleForModifiers.js';
	import { getWeekdays } from './helpers/getWeekdays.js';
	import { getYearOptions } from './helpers/getYearOptions.js';
	import { createNoonOverrides } from './noonDateLib.js';
	import type {
		DayPickerProps,
		Mode,
		Modifiers,
		MoveFocusBy,
		MoveFocusDir,
		SelectedValue,
		SelectHandler,
	} from './types/index.js';
	import { DayFlag, SelectionState, UI } from './UI.js';
	import { useCalendar } from './useCalendar.svelte.js';
	import { setDayPickerContext, type DayPickerContext } from './useDayPicker.js';
	import { useFocus } from './useFocus.svelte.js';
	import { useSelection } from './useSelection.svelte.js';
	import { convertMatchersToTimeZone } from './utils/convertMatchersToTimeZone.js';
	import { rangeIncludesDate } from './utils/rangeIncludesDate.js';
	import { toTimeZone } from './utils/toTimeZone.js';
	import { isDateRange } from './utils/typeguards.js';
	import { withOverrides } from './withOverrides.js';

	/**
	 * Renders the DayPicker calendar component.
	 *
	 * @param initialProps - The props for the DayPicker component.
	 * @returns The rendered DayPicker component.
	 * @group DayPicker
	 * @see https://daypicker.dev
	 */
	let initialProps: DayPickerProps = $props();

	// Svelte: the time zone conversions and the default `today`, as values that replace the
	// caller's own. Every other prop is read from the caller's props as it is.
	const timeZoneOverrides = $derived.by(() => {
		const timeZone = initialProps.timeZone;
		if (!timeZone) return {};
		const dp = initialProps;
		const next: Record<string, unknown> = { timeZone };
		if (dp.today) {
			next.today = toTimeZone(dp.today, timeZone);
		}
		if (dp.month) {
			next.month = toTimeZone(dp.month, timeZone);
		}
		if (dp.defaultMonth) {
			next.defaultMonth = toTimeZone(dp.defaultMonth, timeZone);
		}
		if (dp.startMonth) {
			next.startMonth = toTimeZone(dp.startMonth, timeZone);
		}
		if (dp.endMonth) {
			next.endMonth = toTimeZone(dp.endMonth, timeZone);
		}
		if (dp.mode === 'single' && dp.selected) {
			next.selected = toTimeZone(dp.selected, timeZone);
		} else if (dp.mode === 'multiple' && dp.selected) {
			next.selected = dp.selected?.map((date) => toTimeZone(date, timeZone));
		} else if (dp.mode === 'range' && dp.selected) {
			next.selected = {
				from: dp.selected.from ? toTimeZone(dp.selected.from, timeZone) : dp.selected.from,
				to: dp.selected.to ? toTimeZone(dp.selected.to, timeZone) : dp.selected.to,
			};
		}
		if (dp.disabled !== undefined) {
			next.disabled = convertMatchersToTimeZone(dp.disabled, timeZone);
		}
		if (dp.hidden !== undefined) {
			next.hidden = convertMatchersToTimeZone(dp.hidden, timeZone);
		}
		if (dp.modifiers) {
			const nextModifiers: NonNullable<typeof dp.modifiers> = {};
			Object.keys(dp.modifiers).forEach((key) => {
				nextModifiers[key] = convertMatchersToTimeZone(dp.modifiers?.[key], timeZone);
			});
			next.modifiers = nextModifiers;
		}
		return next;
	});

	const lib = $derived.by(() => {
		const locale = { ...defaultLocale, ...initialProps.locale };
		const weekStartsOn = initialProps.broadcastCalendar ? 1 : initialProps.weekStartsOn;
		const timeZone = initialProps.timeZone;

		const noonOverrides =
			initialProps.noonSafe && timeZone
				? createNoonOverrides(timeZone, {
						weekStartsOn,
						locale,
					})
				: undefined;
		const overrides =
			initialProps.dateLib && noonOverrides
				? { ...noonOverrides, ...initialProps.dateLib }
				: (initialProps.dateLib ?? noonOverrides);

		const dateLib = new DateLib(
			{
				locale,
				weekStartsOn,
				firstWeekContainsDate: initialProps.firstWeekContainsDate,
				useAdditionalWeekYearTokens: initialProps.useAdditionalWeekYearTokens,
				useAdditionalDayOfYearTokens: initialProps.useAdditionalDayOfYearTokens,
				timeZone,
				numerals: initialProps.numerals,
			},
			overrides,
		);

		return {
			dateLib,
			locale,
		};
	});
	const dateLib = $derived(lib.dateLib);
	const locale = $derived(lib.locale);
	const components = $derived(getComponents(initialProps.components));
	const formatters = $derived(getFormatters(initialProps.formatters));
	const labels = $derived(getLabels(initialProps.labels, dateLib.options));
	const classNames = $derived({ ...getDefaultClassNames(), ...initialProps.classNames });

	const defaultToday = $derived(initialProps.today ? undefined : dateLib.today());
	const dp = withOverrides<DayPickerProps>(
		() => initialProps,
		() =>
			defaultToday && !timeZoneOverrides.today
				? { ...timeZoneOverrides, today: defaultToday }
				: timeZoneOverrides,
	);

	const numberOfMonths = $derived(dp.numberOfMonths ?? 1);
	const styles = $derived(dp.styles);

	const calendar = useCalendar(
		() => dp,
		() => dateLib,
	);

	const getModifiers = $derived(
		createGetModifiers(calendar.days, dp, calendar.navStart, calendar.navEnd, dateLib),
	);

	const selection = useSelection(
		() => dp,
		() => dateLib,
	);
	const isSelected = $derived(selection()?.isSelected);
	const select = $derived(selection()?.select);
	const selectedValue = $derived(selection()?.selected);

	const focus = useFocus(
		() => dp,
		calendar,
		() => getModifiers,
		() => isSelected ?? (() => false),
		() => dateLib,
	);

	const weekdays = $derived(getWeekdays(dateLib, dp.ISOWeek, dp.broadcastCalendar, dp.today));

	const isInteractive = $derived(dp.mode !== undefined || dp.onDayClick !== undefined);

	const handlePreviousClick = () => {
		const previousMonth = calendar.previousMonth;
		if (!previousMonth) return;
		calendar.goToMonth(previousMonth);
		dp.onPrevClick?.(previousMonth);
	};

	const handleNextClick = () => {
		const nextMonth = calendar.nextMonth;
		if (!nextMonth) return;
		calendar.goToMonth(nextMonth);
		dp.onNextClick?.(nextMonth);
	};

	const handleDayClick = (day: CalendarDay, m: Modifiers) => (e: MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();
		focus.setFocused(day);
		if (m.disabled) {
			return;
		}
		select?.(day.date, m, e);
		dp.onDayClick?.(day.date, m, e);
	};

	const handleDayFocus = (day: CalendarDay, m: Modifiers) => (e: FocusEvent) => {
		focus.setFocused(day);
		dp.onDayFocus?.(day.date, m, e);
	};

	/** Svelte: true from a keyboard focus move until its DOM update has run. */
	let updating = false;

	const handleDayBlur = (day: CalendarDay, m: Modifiers) => (e: FocusEvent) => {
		// Svelte: a keyed week row that a month change moves blurs its focused button in Chrome.
		// React ignores DOM events while it commits; here a blur during the update ignores the same way.
		if (updating) return;
		focus.blur();
		dp.onDayBlur?.(day.date, m, e);
	};

	const handleDayKeyDown = (day: CalendarDay, modifiers: Modifiers) => (e: KeyboardEvent) => {
		const keyMap: Record<string, [MoveFocusBy, MoveFocusDir]> = {
			ArrowLeft: [e.shiftKey ? 'month' : 'day', dp.dir === 'rtl' ? 'after' : 'before'],
			ArrowRight: [e.shiftKey ? 'month' : 'day', dp.dir === 'rtl' ? 'before' : 'after'],
			ArrowDown: [e.shiftKey ? 'year' : 'week', 'after'],
			ArrowUp: [e.shiftKey ? 'year' : 'week', 'before'],
			PageUp: [e.shiftKey ? 'year' : 'month', 'before'],
			PageDown: [e.shiftKey ? 'year' : 'month', 'after'],
			Home: ['startOfWeek', 'before'],
			End: ['endOfWeek', 'after'],
		};
		if (keyMap[e.key]) {
			e.preventDefault();
			e.stopPropagation();
			const [moveBy, moveDir] = keyMap[e.key];
			updating = true;
			void tick().then(() => (updating = false));
			focus.moveFocus(moveBy, moveDir);
		}
		dp.onDayKeyDown?.(day.date, modifiers, e);
	};

	const handleDayMouseEnter = (day: CalendarDay, modifiers: Modifiers) => (e: MouseEvent) => {
		dp.onDayMouseEnter?.(day.date, modifiers, e);
	};

	const handleDayMouseLeave = (day: CalendarDay, modifiers: Modifiers) => (e: MouseEvent) => {
		dp.onDayMouseLeave?.(day.date, modifiers, e);
	};

	const handleMonthChange = (date: Date, monthOffset: number) => (e: Event) => {
		const selectedMonth = Number((e.target as HTMLSelectElement).value);
		const month = dateLib.setMonth(dateLib.startOfMonth(date), selectedMonth);
		calendar.goToMonth(dateLib.addMonths(month, -monthOffset));
	};

	const handleYearChange = (date: Date, monthOffset: number) => (e: Event) => {
		const selectedYear = Number((e.target as HTMLSelectElement).value);
		const month = dateLib.setYear(dateLib.startOfMonth(date), selectedYear);
		calendar.goToMonth(dateLib.addMonths(month, -monthOffset));
	};

	const className = $derived([classNames[UI.Root], dp.class].filter(Boolean).join(' '));
	// Svelte: styles are declaration strings, merged by joining them (the later wins).
	const style = $derived([styles?.[UI.Root], dp.style].filter(Boolean).join('; ') || undefined);

	const dataAttributes = $derived(getDataAttributes(dp));

	const getDropdownStyle = (dropdown: UI.MonthsDropdown | UI.YearsDropdown) => {
		const dropdownStyle = styles?.[UI.Dropdown];
		const specificDropdownStyle = styles?.[dropdown];

		if (!dropdownStyle && !specificDropdownStyle) {
			return undefined;
		}

		return [dropdownStyle, specificDropdownStyle].filter(Boolean).join('; ');
	};

	setDayPickerContext(<DayPickerContext<{ mode?: Mode; required?: boolean }>>{
		get dayPickerProps() {
			return dp;
		},
		get selected() {
			return selectedValue as SelectedValue<{ mode?: Mode; required?: boolean }>;
		},
		get select() {
			return select as SelectHandler<{ mode?: Mode; required?: boolean }>;
		},
		get isSelected() {
			return isSelected;
		},
		get months() {
			return calendar.months;
		},
		get nextMonth() {
			return calendar.nextMonth;
		},
		get previousMonth() {
			return calendar.previousMonth;
		},
		goToMonth: (month) => calendar.goToMonth(month),
		get getModifiers() {
			return getModifiers;
		},
		get components() {
			return components;
		},
		get classNames() {
			return classNames;
		},
		get styles() {
			return styles;
		},
		get labels() {
			return labels;
		},
		get formatters() {
			return formatters;
		},
	});

	/** A day's modifiers, with the focus and selection states added. */
	function dayModifiers(day: CalendarDay) {
		const { date } = day;
		const modifiers = getModifiers(day);

		modifiers[DayFlag.focused] = !modifiers.hidden && Boolean(focus.focused?.isEqualTo(day));

		modifiers[SelectionState.selected] = isSelected?.(date) || modifiers.selected;

		if (isDateRange(selectedValue)) {
			// add range modifiers
			const { from, to } = selectedValue;
			modifiers[SelectionState.range_start] = Boolean(from && to && dateLib.isSameDay(date, from));
			modifiers[SelectionState.range_end] = Boolean(from && to && dateLib.isSameDay(date, to));
			modifiers[SelectionState.range_middle] = rangeIncludesDate(
				selectedValue,
				date,
				true,
				dateLib,
			);
		}
		return modifiers;
	}

	const srOnly =
		'border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; width: 1px; white-space: nowrap; word-wrap: normal';
</script>

{#snippet nav()}
	<components.Nav
		class={classNames[UI.Nav]}
		style={styles?.[UI.Nav]}
		aria-label={labels.labelNav()}
		onPreviousClick={handlePreviousClick}
		onNextClick={handleNextClick}
		previousMonth={calendar.previousMonth}
		nextMonth={calendar.nextMonth}
	/>
{/snippet}

{#snippet monthControl(
	month: Date,
	monthOffset: number,
	captionLayout: DayPickerProps['captionLayout'],
)}
	{#if captionLayout === 'dropdown' || captionLayout === 'dropdown-months'}
		<components.MonthsDropdown
			class={classNames[UI.MonthsDropdown]}
			aria-label={labels.labelMonthDropdown()}
			disabled={Boolean(dp.disableNavigation)}
			onchange={handleMonthChange(month, monthOffset)}
			options={getMonthOptions(month, calendar.navStart, calendar.navEnd, formatters, dateLib)}
			style={getDropdownStyle(UI.MonthsDropdown)}
			value={dateLib.getMonth(month)}
		/>
	{:else}
		<span>{formatters.formatMonthDropdown(month, dateLib)}</span>
	{/if}
{/snippet}
{#snippet yearControl(
	month: Date,
	monthOffset: number,
	captionLayout: DayPickerProps['captionLayout'],
)}
	{#if captionLayout === 'dropdown' || captionLayout === 'dropdown-years'}
		<components.YearsDropdown
			class={classNames[UI.YearsDropdown]}
			aria-label={labels.labelYearDropdown(dateLib.options)}
			disabled={Boolean(dp.disableNavigation)}
			onchange={handleYearChange(month, monthOffset)}
			options={getYearOptions(
				calendar.navStart,
				calendar.navEnd,
				formatters,
				dateLib,
				Boolean(dp.reverseYears),
			)}
			style={getDropdownStyle(UI.YearsDropdown)}
			value={dateLib.getYear(month)}
		/>
	{:else}
		<span>{formatters.formatYearDropdown(month, dateLib)}</span>
	{/if}
{/snippet}

<components.Root
	class={className}
	{style}
	dir={dp.dir as 'ltr' | 'rtl' | 'auto' | undefined}
	id={dp.id}
	lang={dp.lang ?? locale.code}
	{...{ nonce: dp.nonce }}
	title={dp.title}
	role={dp.role}
	aria-label={dp['aria-label']}
	aria-labelledby={dp['aria-labelledby']}
	{...dataAttributes}
>
	<components.Months class={classNames[UI.Months]} style={styles?.[UI.Months]}>
		{#if !dp.hideNavigation && !dp.navLayout}
			{@render nav()}
		{/if}
		{#each calendar.months as calendarMonth, displayIndex (displayIndex)}
			{@const monthOffset = dp.reverseMonths
				? calendar.months.length - 1 - displayIndex
				: displayIndex}
			<components.Month
				class={classNames[UI.Month]}
				style={styles?.[UI.Month]}
				{displayIndex}
				{calendarMonth}
			>
				{#if dp.navLayout === 'around' && !dp.hideNavigation && displayIndex === 0}
					<components.PreviousMonthButton
						type="button"
						class={classNames[UI.PreviousMonthButton]}
						style={styles?.[UI.PreviousMonthButton]}
						tabindex={calendar.previousMonth ? undefined : -1}
						aria-disabled={calendar.previousMonth ? undefined : true}
						aria-label={labels.labelPrevious(calendar.previousMonth)}
						onclick={handlePreviousClick}
					>
						<components.Chevron
							disabled={calendar.previousMonth ? undefined : true}
							class={classNames[UI.Chevron]}
							style={styles?.[UI.Chevron]}
							orientation={dp.dir === 'rtl' ? 'right' : 'left'}
						/>
					</components.PreviousMonthButton>
				{/if}
				<components.MonthCaption
					class={classNames[UI.MonthCaption]}
					style={styles?.[UI.MonthCaption]}
					{calendarMonth}
					{displayIndex}
				>
					{#if dp.captionLayout?.startsWith('dropdown')}
						{@const captionLayout = dp.captionLayout}
						<components.DropdownNav class={classNames[UI.Dropdowns]} style={styles?.[UI.Dropdowns]}>
							{#if dateLib.getMonthYearOrder() === 'year-first'}
								{@render yearControl(calendarMonth.date, monthOffset, captionLayout)}
								{@render monthControl(calendarMonth.date, monthOffset, captionLayout)}
							{:else}
								{@render monthControl(calendarMonth.date, monthOffset, captionLayout)}
								{@render yearControl(calendarMonth.date, monthOffset, captionLayout)}
							{/if}
							<span role="status" aria-live="polite" style={srOnly}>
								{formatters.formatCaption(calendarMonth.date, dateLib.options, dateLib)}
							</span>
						</components.DropdownNav>
					{:else}
						<components.CaptionLabel
							class={classNames[UI.CaptionLabel]}
							style={styles?.[UI.CaptionLabel]}
							role="status"
							aria-live="polite"
						>
							{formatters.formatCaption(calendarMonth.date, dateLib.options, dateLib)}
						</components.CaptionLabel>
					{/if}
				</components.MonthCaption>
				{#if dp.navLayout === 'around' && !dp.hideNavigation && displayIndex === numberOfMonths - 1}
					<components.NextMonthButton
						type="button"
						class={classNames[UI.NextMonthButton]}
						style={styles?.[UI.NextMonthButton]}
						tabindex={calendar.nextMonth ? undefined : -1}
						aria-disabled={calendar.nextMonth ? undefined : true}
						aria-label={labels.labelNext(calendar.nextMonth)}
						onclick={handleNextClick}
					>
						<components.Chevron
							disabled={calendar.nextMonth ? undefined : true}
							class={classNames[UI.Chevron]}
							style={styles?.[UI.Chevron]}
							orientation={dp.dir === 'rtl' ? 'left' : 'right'}
						/>
					</components.NextMonthButton>
				{/if}
				{#if displayIndex === numberOfMonths - 1 && dp.navLayout === 'after' && !dp.hideNavigation}
					{@render nav()}
				{/if}

				<components.MonthGrid
					role="grid"
					aria-multiselectable={dp.mode === 'multiple' || dp.mode === 'range'}
					aria-label={labels.labelGrid(calendarMonth.date, dateLib.options, dateLib) || undefined}
					class={classNames[UI.MonthGrid]}
					style={styles?.[UI.MonthGrid]}
				>
					{#if !dp.hideWeekdays}
						<components.Weekdays class={classNames[UI.Weekdays]} style={styles?.[UI.Weekdays]}>
							{#if dp.showWeekNumber}
								<components.WeekNumberHeader
									aria-label={labels.labelWeekNumberHeader(dateLib.options)}
									class={classNames[UI.WeekNumberHeader]}
									style={styles?.[UI.WeekNumberHeader]}
									scope="col"
								>
									{formatters.formatWeekNumberHeader()}
								</components.WeekNumberHeader>
							{/if}
							{#each weekdays as weekday (String(weekday))}
								<components.Weekday
									aria-label={labels.labelWeekday(weekday, dateLib.options, dateLib)}
									class={classNames[UI.Weekday]}
									style={styles?.[UI.Weekday]}
									scope="col"
								>
									{formatters.formatWeekdayName(weekday, dateLib.options, dateLib)}
								</components.Weekday>
							{/each}
						</components.Weekdays>
					{/if}
					<components.Weeks class={classNames[UI.Weeks]} style={styles?.[UI.Weeks]}>
						{#each calendarMonth.weeks as week (week.weekNumber)}
							<components.Week class={classNames[UI.Week]} style={styles?.[UI.Week]} {week}>
								{#if dp.showWeekNumber}
									<components.WeekNumber
										{week}
										style={styles?.[UI.WeekNumber]}
										aria-label={labels.labelWeekNumber(week.weekNumber, {
											locale,
										})}
										class={classNames[UI.WeekNumber]}
										scope="row"
										role="rowheader"
									>
										{formatters.formatWeekNumber(week.weekNumber, dateLib)}
									</components.WeekNumber>
								{/if}
								{#each week.days as day (`${day.isoDate}_${day.displayMonthId}`)}
									{@const date = day.date}
									{@const modifiers = dayModifiers(day)}
									<components.Day
										{day}
										{modifiers}
										class={getClassNamesForModifiers(
											modifiers,
											classNames,
											dp.modifiersClassNames,
										).join(' ')}
										style={getStyleForModifiers(modifiers, styles, dp.modifiersStyles) || undefined}
										role="gridcell"
										aria-selected={modifiers.selected || undefined}
										aria-label={!isInteractive && !modifiers.hidden
											? labels.labelGridcell(date, modifiers, dateLib.options, dateLib)
											: undefined}
										data-day={day.isoDate}
										data-month={day.outside ? day.dateMonthId : undefined}
										data-selected={modifiers.selected || undefined}
										data-disabled={modifiers.disabled || undefined}
										data-hidden={modifiers.hidden || undefined}
										data-outside={day.outside || undefined}
										data-focused={modifiers.focused || undefined}
										data-today={modifiers.today || undefined}
									>
										{#if !modifiers.hidden && isInteractive}
											<components.DayButton
												class={classNames[UI.DayButton]}
												style={styles?.[UI.DayButton]}
												type="button"
												{day}
												{modifiers}
												disabled={(!modifiers.focused && modifiers.disabled) || undefined}
												aria-disabled={(modifiers.focused && modifiers.disabled) || undefined}
												tabindex={focus.isFocusTarget(day) ? 0 : -1}
												aria-label={labels.labelDayButton(
													date,
													modifiers,
													dateLib.options,
													dateLib,
												)}
												onclick={handleDayClick(day, modifiers)}
												onblur={handleDayBlur(day, modifiers)}
												onfocus={handleDayFocus(day, modifiers)}
												onkeydown={handleDayKeyDown(day, modifiers)}
												onmouseenter={handleDayMouseEnter(day, modifiers)}
												onmouseleave={handleDayMouseLeave(day, modifiers)}
											>
												{formatters.formatDay(date, dateLib.options, dateLib)}
											</components.DayButton>
										{:else if !modifiers.hidden}
											{formatters.formatDay(day.date, dateLib.options, dateLib)}
										{/if}
									</components.Day>
								{/each}
							</components.Week>
						{/each}
					</components.Weeks>
				</components.MonthGrid>
			</components.Month>
		{/each}
	</components.Months>
	{#if dp.footer}
		{@const footer = dp.footer}
		<components.Footer
			class={classNames[UI.Footer]}
			style={styles?.[UI.Footer]}
			role="status"
			aria-live="polite"
		>
			{#if typeof footer === 'string'}{footer}{:else}{@render footer()}{/if}
		</components.Footer>
	{/if}
</components.Root>
