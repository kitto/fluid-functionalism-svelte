<!-- Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ 033f95e7 (DatePickerCore) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Date picker core
	//
	// Everything both flavors share: the field and ghost triggers, the date
	// popover's contents (calendar + presets), the time fields with their slot
	// lists, and the label formatting. The flavor files differ only in the
	// popover primitive they pass in as `Popover`.
	//
	// Labels and times are formatted with Intl; nothing here imports a date
	// library. Times are "HH:mm" strings on the same day as the date.
	// ---------------------------------------------------------------------------
	import { untrack, type Component } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useShape, usePopupShape } from '#lib/shape-context/index.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useFluidHover, useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { Calendar, WEEK_COL_RATIO } from '#lib/components/ui/calendar/index.js';
	import TimeField from './time-field.svelte';
	import PresetList from './preset-list.svelte';
	import {
		LAST_MINUTE,
		PRESETS_WIDTH,
		buildSlots,
		formatDateLabel,
		formatDuration,
		formatRangeLabel,
		formValue,
		labelParts,
		minutesToTime,
		parseDateInput,
		pickAckMs,
		rangeLabelOptions,
		rangeWithYear,
		resolveHourCycle,
		sameDay,
		shiftEnd,
		singleLabelOptions,
		timeToMinutes,
		widestLabelParts,
		type DatePickerAnchorProps,
		type DatePickerCoreProps,
		type DatePickerPreset,
		type DateRange,
		type LabelPart,
		type SegmentScope,
		type TimeRange,
	} from './date-picker-core.js';

	let {
		Popover,
		mode = 'single',
		variant = 'outline',
		size,
		placeholder,
		disabled,
		clearable = true,
		fitLabel = false,
		typeable = false,
		numberOfMonths: numberOfMonthsProp,
		orientation = 'auto',
		calendarProps,
		step = 15,
		hourCycle: hourCycleProp,
		locale,
		class: className,
		id,
		'aria-label': ariaLabel,
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		open: openProp = $bindable(),
		defaultOpen,
		onOpenChange,
		time: timeProp = $bindable(),
		defaultTime,
		onTimeChange,
		timeRange: timeRangeProp = $bindable(),
		defaultTimeRange,
		onTimeRangeChange,
		presets: presetsProp,
	}: DatePickerCoreProps = $props();

	const presets = $derived(mode === 'range' ? presetsProp : undefined);
	const numberOfMonths = $derived(numberOfMonthsProp ?? (mode === 'range' ? 2 : 1));

	/**
	 * Svelte: upstream's useControllable over a bindable prop. The value lives here and follows
	 * the prop whenever the prop changes; a change writes the prop back (`bind:`) and calls the
	 * handler. An unbound prop is overridden locally on change, as every bindable prop here.
	 */
	function useControllable<T>(
		get: () => T | undefined,
		set: (next: T) => void,
		fallback: () => T,
		onChange: () => ((next: T) => void) | undefined,
	) {
		let current = $state.raw<T>(untrack(() => get() ?? fallback()));
		let seen = untrack(get);
		$effect.pre(() => {
			const next = get();
			if (next === seen) return;
			seen = next;
			current = next as T;
		});
		return {
			get current() {
				return current;
			},
			set(next: T) {
				current = next;
				seen = next;
				set(next);
				onChange()?.(next);
			},
		};
	}

	const valueState = useControllable<Date | DateRange | undefined>(
		() => value,
		(next) => (value = next as never),
		() => defaultValue,
		() => onValueChange as ((v: Date | DateRange | undefined) => void) | undefined,
	);
	// Svelte: a time field shows when `time` or `defaultTime` is set (null included); upstream
	// checks for the key, which a Svelte component can't see.
	const hasTime = $derived(timeProp !== undefined || defaultTime !== undefined);
	const hasTimeRange = $derived(timeRangeProp !== undefined || defaultTimeRange !== undefined);
	const timeState = useControllable<string | null>(
		() => timeProp,
		(next) => (timeProp = next),
		() => defaultTime ?? null,
		() => onTimeChange,
	);
	const timeRangeState = useControllable<TimeRange | null>(
		() => timeRangeProp,
		(next) => (timeRangeProp = next),
		() => defaultTimeRange ?? null,
		() => onTimeRangeChange,
	);
	const openState = useControllable<boolean>(
		() => openProp,
		(next) => (openProp = next),
		() => defaultOpen ?? false,
		() => onOpenChange,
	);
	const setValue = (next: Date | DateRange | undefined) => valueState.set(next);
	const time = $derived(timeState.current);
	const timeRange = $derived(timeRangeState.current);
	const open = $derived(openState.current);

	const shape = useShape();
	const popupShape = usePopupShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const icons = useIcons();
	const CalendarIcon = $derived(icons.calendar);
	const ClockIcon = $derived(icons.clock);
	const ArrowIcon = $derived(icons['arrow-right']);
	const ClearIcon = $derived(icons.x);
	const hourCycle = $derived(resolveHourCycle(locale, hourCycleProp));

	// While a range is being picked, its partial value lives here; the
	// consumer only ever sees complete ranges.
	let draft = $state.raw<DateRange | undefined>(undefined);
	let month = $state.raw<Date | undefined>(undefined);
	let layout = $state<'horizontal' | 'vertical'>('horizontal');
	let ack: number | null = null;
	$effect(() => () => {
		if (ack !== null) clearTimeout(ack);
	});

	const cellSize = $derived(calendarProps?.cellSize ?? (compact ? 32 : 36));
	// Svelte: the clock, read again on each open and each press or focus in the picker; upstream
	// reads it on every render.
	let now = $state.raw(new Date());
	const setOpen = (next: boolean) => {
		if (ack !== null) {
			clearTimeout(ack);
			ack = null;
		}
		if (next) {
			now = new Date();
			// Opens on the value's month, laid out for the room the viewport has.
			const current = valueState.current;
			const anchor = current instanceof Date ? current : (current as DateRange | undefined)?.from;
			month = anchor ?? new Date();
			if (orientation === 'auto' && numberOfMonths > 1 && typeof window !== 'undefined') {
				const needed =
					(7 + (calendarProps?.showWeekNumber ? WEEK_COL_RATIO : 0)) * cellSize * 2 +
					24 +
					24 +
					(presets?.length ? PRESETS_WIDTH : 0);
				layout = window.innerWidth - 16 >= needed ? 'horizontal' : 'vertical';
			}
		} else {
			draft = undefined;
		}
		openState.set(next);
	};
	const resolvedOrientation = $derived(orientation === 'auto' ? layout : orientation);

	const nowMinutes = $derived(now.getHours() * 60 + now.getMinutes());
	const range = $derived(
		mode === 'range' ? (valueState.current as DateRange | undefined) : undefined,
	);
	const single = $derived(mode === 'single' ? (valueState.current as Date | undefined) : undefined);
	const hasValue = $derived(mode === 'range' ? !!range?.from : !!single);

	// Typing a date (typeable): the field's text while it's edited, and what
	// it parses to, previewed in the calendar until it's set.
	let typed = $state<string | null>(null);
	const typedValue = $derived(
		typed !== null && typed.trim() !== '' ? parseDateInput(typed, mode, locale, now) : null,
	);
	let typedInputRef = $state<HTMLInputElement | null>(null);
	let typedFieldRef = $state<HTMLElement | null>(null);
	let popupContentRef = $state<HTMLDivElement | null>(null);
	let typing = $state(false);
	let pointerFocus = false;
	const commitTyped = () => {
		if (typed === null) return;
		if (typed.trim() === '') setValue(undefined);
		else if (typedValue) setValue(typedValue);
		typed = null;
	};
	const dateLabel = $derived(
		mode === 'range'
			? range?.from
				? formatRangeLabel(range, locale)
				: (placeholder ?? 'Pick dates')
			: single
				? formatDateLabel(single, locale)
				: (placeholder ?? 'Pick a date'),
	);

	// The date keeps the width of its widest possible label (and of the
	// placeholder), so picking Oct 1 or Oct 31 never moves what follows.
	const year = $derived(now.getFullYear());
	const singleTime = $derived(single?.getTime());
	const fromTime = $derived(range?.from?.getTime());
	const toTime = $derived(range?.to?.getTime());
	const labelSizer = $derived.by(() => {
		if (mode === 'range') {
			const from = fromTime !== undefined ? new Date(fromTime) : new Date(year, 0, 1);
			const to = toTime !== undefined ? new Date(toTime) : from;
			const options = rangeLabelOptions(
				rangeWithYear(
					{
						from: fromTime !== undefined ? from : undefined,
						to: toTime !== undefined ? to : undefined,
					},
					new Date(year, 0, 1),
				),
			);
			const sample: LabelPart[] = [
				...labelParts(from, locale, options),
				{ type: 'literal', value: ' → ' },
				...labelParts(to, locale, options),
			];
			return widestLabelParts(sample, locale, options);
		}
		const date = singleTime !== undefined ? new Date(singleTime) : new Date(year, 0, 1);
		const options = singleLabelOptions(date.getFullYear() !== year);
		return widestLabelParts(labelParts(date, locale, options), locale, options);
	});
	const labelPlaceholder = $derived(
		placeholder ?? (mode === 'range' ? 'Pick dates' : 'Pick a date'),
	);

	// Segment hover scope: date, time(s), clear.
	let segmentsRef = $state<HTMLDivElement | null>(null);
	// Too narrow for date and time on one row (a phone, a side panel), the
	// time moves to a second row under the date. The one-row width is measured
	// while on one row; the segments size to their widest value, so it holds.
	let twoRows = $state(false);
	let rowWidth = 0;
	const timed = $derived(hasTime || hasTimeRange);
	$effect(() => {
		const el = segmentsRef;
		const parent = el?.parentElement;
		if (!el || !parent || !timed) {
			twoRows = false;
			return;
		}
		const measure = () => {
			// The content's width, not the box's: the field's min-width lets a
			// flex parent shrink the box under its content.
			if (el.dataset.twoRows === undefined) {
				rowWidth = el.scrollWidth + el.offsetWidth - el.clientWidth;
			}
			const cs = getComputedStyle(parent);
			const room = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
			twoRows = rowWidth > room + 0.5;
		};
		measure();
		if (typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(measure);
		ro.observe(parent);
		ro.observe(el);
		return () => ro.disconnect();
	});
	const segmentHover = useFluidHover(
		() => segmentsRef,
		() => ({ axis: twoRows ? 'xy' : 'x', gapClick: false }),
	);
	const scope: SegmentScope = {
		get registerItem() {
			return segmentHover.registerItem;
		},
		groupRef: () => segmentsRef,
	};
	let dateEl = $state<HTMLElement | null>(null);
	useRegisterFluidHoverItem(
		() => segmentHover.registerItem,
		() => 0,
		() => dateEl,
	);
	// The clear button mounts only once there is a value, after the scope's
	// first registration pass, so it registers through a callback ref: the
	// highlight then glides behind it like any segment.
	// Svelte: an attachment (React: a callback ref).
	const clearRef = (el: HTMLButtonElement) => {
		segmentHover.registerItem(9, el);
		return () => segmentHover.registerItem(9, null, el);
	};
	// AnimatePresence initial={false}: a clear button there on mount shows without a fade.
	const clearPresence = presenceGroup();

	const field = $derived(variant === 'outline');
	// Segments sit 2px inside the field (plus its 1px border); their corners
	// nest inside its radius: 8 - 3 = 5px rounded, 20 - 3 = 17px pill, 0 sharp.
	const innerRadius = $derived(
		field
			? { rounded: 'rounded-[5px]', pill: 'rounded-[17px]', sharp: 'rounded-none' }[shape.variant]
			: shape.bg,
	);
	const segmentClass = $derived(
		cn(
			'relative z-[1] inline-flex h-full items-center outline-none',
			'transition-[color] duration-80',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			// Two rows take the compact inset, so the time row still fits a phone
			// inside the roomier field padding.
			compact || twoRows ? 'px-1.5' : 'px-2',
			innerRadius,
		),
	);

	// The date as a field (typeable): the same segment, its text editable.
	// It sizes to what's shown (or, without fitLabel, also to the widest
	// label), and keeps focus while the calendar is open.
	const typedText = $derived(typed ?? (hasValue ? dateLabel : ''));
	// Svelte: React's onChange skips an input event that leaves the value as it was.
	let lastTyped: string | null = null;
	$effect.pre(() => {
		lastTyped = typedText;
	});

	const calendarSelected = $derived(typedValue ?? (mode === 'range' ? (draft ?? range) : single));
	const onCalendarSelect = (next: Date | DateRange | undefined) => {
		typed = null;
		if (mode === 'single') {
			setValue(next as Date | undefined);
			if (next) {
				if (ack !== null) clearTimeout(ack);
				ack = window.setTimeout(() => {
					ack = null;
					setOpen(false);
				}, pickAckMs);
			}
			return;
		}
		const r = next as DateRange | undefined;
		if (r?.from && !r.to) {
			draft = r;
			return;
		}
		const wasPicking = !!draft;
		const picking = draft;
		draft = undefined;
		if (!wasPicking) {
			setValue(r);
			return;
		}
		// A pick that lands the end commits and closes. Escape restoring the
		// previous range lands here too, sharing no endpoint with the draft.
		const completes =
			!!r?.from && !!r.to && (sameDay(r.from, picking?.from) || sameDay(r.to, picking?.from));
		if (completes) {
			setValue(r);
			if (ack !== null) clearTimeout(ack);
			ack = window.setTimeout(() => {
				ack = null;
				setOpen(false);
			}, pickAckMs);
		}
	};

	const showPresets = $derived(mode === 'range' && !!presets?.length);
	const stacked = $derived(resolvedOrientation === 'vertical');

	// Time segments.
	const startMinutes = $derived(hasTimeRange ? timeToMinutes(timeRange?.start) : null);
	const endMinutes = $derived(hasTimeRange ? timeToMinutes(timeRange?.end) : null);
	const daySlots = $derived(buildSlots(step));
	const endSlots = $derived(buildSlots(step, startMinutes ?? nowMinutes - (nowMinutes % step)));
	const showDuration = $derived(
		startMinutes !== null && endMinutes !== null && endMinutes > startMinutes,
	);

	// Stacked, each row keeps the one-row height (inside the field's 1px
	// border and 2px padding), so the segments' h-full still resolves.
	const rowStyle = $derived(
		twoRows ? `height: ${sizeClasses.controlHeight - (field ? 6 : 0)}px` : undefined,
	);
	// Svelte: the clear button's height goes in a `style:` directive, so a change of row
	// count doesn't rewrite the opacity motion is animating on it.
	const rowHeight = $derived(
		twoRows ? `${sizeClasses.controlHeight - (field ? 6 : 0)}px` : undefined,
	);
	const clearable_ = $derived(
		field && clearable && (hasValue || (hasTime && !!time) || (hasTimeRange && !!timeRange)),
	);

	// Svelte: the calendar takes `selected` for one mode at a time, as the props' union says.
	const CalendarAny = Calendar as unknown as Component<Record<string, unknown>>;
	const clearMotion = (): MotionProps => ({
		initial: clearPresence.initial({ opacity: 0 }),
		animate: { opacity: 1, transition: spring.fast },
	});
</script>

<!-- Time fields lead with a decorative icon, drawn like the date's calendar. -->
{#snippet clockIcon()}
	<ClockIcon
		aria-hidden="true"
		size={sizeClasses.icon}
		strokeWidth={1.5}
		class="shrink-0 text-muted-foreground"
	/>
{/snippet}
{#snippet arrowIcon()}
	<ArrowIcon
		aria-hidden="true"
		size={sizeClasses.icon}
		strokeWidth={1.5}
		class="shrink-0 text-muted-foreground"
	/>
{/snippet}

{#snippet dateTrigger(props: DatePickerAnchorProps)}
	<button
		{...props}
		bind:this={dateEl}
		type="button"
		{id}
		{disabled}
		aria-label={ariaLabel ? `${ariaLabel}: ${dateLabel}` : undefined}
		data-slot="date-picker-trigger"
		data-placeholder={hasValue ? undefined : ''}
		class={cn(
			segmentClass,
			// Icon-to-label gap matches Button's, at both sizes.
			compact ? 'gap-1' : 'gap-1.5',
			'cursor-pointer whitespace-nowrap',
			field && !hasTime && !hasTimeRange && 'flex-1',
			hasValue ? 'text-foreground' : 'text-muted-foreground',
			// Held while the calendar is open: the pointer has left for it, so
			// the shared hover highlight has moved on.
			open && 'bg-active text-foreground',
		)}
	>
		{#if field}
			<CalendarIcon
				size={sizeClasses.icon}
				strokeWidth={1.5}
				class="shrink-0 text-muted-foreground"
			/>
		{/if}
		<!-- Left-aligned: a button centers its text, which would float the date
		     inside its fixed width. -->
		<span class="inline-grid text-left tabular-nums">
			<span class="col-start-1 row-start-1 [text-box:trim-both_cap_alphabetic]">
				{dateLabel}
			</span>
			{#if !fitLabel}
				<span
					aria-hidden="true"
					class="invisible col-start-1 row-start-1 inline-flex whitespace-pre"
				>
					{#each labelSizer as options, i (i)}
						<span class="inline-grid">
							{#each options as option (option)}
								<!-- Trimmed per part: text-box trim skips flex containers. -->
								<span class="col-start-1 row-start-1 [text-box:trim-both_cap_alphabetic]">
									{option}
								</span>
							{/each}
						</span>
					{/each}
				</span>
			{/if}
			{#if !fitLabel}
				<span
					aria-hidden="true"
					class="invisible col-start-1 row-start-1 whitespace-pre [text-box:trim-both_cap_alphabetic]"
				>
					{labelPlaceholder}
				</span>
			{/if}
		</span>
	</button>
{/snippet}

{#snippet dateField()}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<span
		bind:this={
			() => typedFieldRef,
			(el) => {
				typedFieldRef = el;
				dateEl = el;
			}
		}
		data-slot="date-picker-trigger"
		data-placeholder={hasValue || typed ? undefined : ''}
		data-typing={typing || undefined}
		onclick={() => typedInputRef?.focus()}
		onpointerdown={() => {
			pointerFocus = true;
		}}
		class={cn(
			segmentClass,
			compact ? 'gap-1' : 'gap-1.5',
			'cursor-text whitespace-nowrap',
			'data-[typing]:ring-1 data-[typing]:ring-[color:var(--focus-ring,#6B97FF)]',
			field && !hasTime && !hasTimeRange && 'flex-1',
			hasValue || typed ? 'text-foreground' : 'text-muted-foreground',
			open && 'text-foreground',
		)}
	>
		{#if field}
			<CalendarIcon
				size={sizeClasses.icon}
				strokeWidth={1.5}
				class="shrink-0 text-muted-foreground"
			/>
		{/if}
		<span class="inline-grid text-left tabular-nums">
			<span aria-hidden="true" class="invisible col-start-1 row-start-1 whitespace-pre">
				{typedText || labelPlaceholder}
			</span>
			{#if !fitLabel}
				<span
					aria-hidden="true"
					class="invisible col-start-1 row-start-1 inline-flex whitespace-pre"
				>
					{#each labelSizer as options, i (i)}
						<span class="inline-grid">
							{#each options as option (option)}
								<span class="col-start-1 row-start-1">
									{option}
								</span>
							{/each}
						</span>
					{/each}
				</span>
			{/if}
			<!-- A text input's intrinsic width would size the cell; size 1 lets
			     the invisible copy decide it. -->
			<!-- The combobox opens a dialog (the calendar), named by aria-haspopup, as upstream's;
			     there is no listbox for aria-controls to name. -->
			<!-- svelte-ignore a11y_role_has_required_aria_props -->
			<input
				bind:this={typedInputRef}
				{id}
				type="text"
				size={1}
				role="combobox"
				aria-label={ariaLabel ?? labelPlaceholder}
				aria-expanded={!!open}
				aria-haspopup="dialog"
				autocomplete="off"
				spellcheck={false}
				{disabled}
				placeholder={labelPlaceholder}
				value={typedText}
				class={cn(
					'col-start-1 row-start-1 w-full min-w-0 rounded-none bg-transparent p-0 text-left tabular-nums text-inherit outline-none placeholder:text-muted-foreground',
					sizeClasses.field,
				)}
				onfocus={(e) => {
					// The ring for a keyboard arrival only: a text field matches
					// :focus-visible on a click too, and a click needs no ring.
					typing = !pointerFocus;
					pointerFocus = false;
					e.currentTarget.select();
					if (!open) setOpen(true);
				}}
				onclick={() => {
					if (!open) setOpen(true);
				}}
				oninput={(e) => {
					const next = e.currentTarget.value;
					if (next === lastTyped) return;
					lastTyped = next;
					typed = next;
					if (!open) setOpen(true);
					const parsed = next.trim() ? parseDateInput(next, mode, locale, now) : null;
					const at = parsed instanceof Date ? parsed : parsed?.from;
					if (at) month = at;
				}}
				onkeydown={(e) => {
					if (e.key === 'Enter') {
						e.preventDefault();
						commitTyped();
						setOpen(false);
					} else if (e.key === 'Escape' && (open || typed !== null)) {
						e.preventDefault();
						e.stopPropagation();
						typed = null;
						setOpen(false);
					}
				}}
				onblur={(e) => {
					typing = false;
					// Into the calendar or its presets: still editing.
					if (popupContentRef?.contains(e.relatedTarget as Node)) return;
					commitTyped();
					setOpen(false);
				}}
			/>
		</span>
	</span>
{/snippet}

{#snippet presetList()}
	{#if showPresets}
		<div
			class={cn(
				'shrink-0',
				stacked ? 'mt-1 border-t border-border pt-1' : 'w-[152px] border-r border-border pr-1',
			)}
		>
			<PresetList
				presets={presets!}
				value={range}
				onPick={(preset: DatePickerPreset) => {
					draft = undefined;
					setValue(preset.range);
					if (preset.range.from) month = preset.range.from;
				}}
			/>
		</div>
	{/if}
{/snippet}

{#snippet popupContent()}
	<div
		bind:this={popupContentRef}
		class={cn(
			// Same box as the popup: its corners follow the popup's 12px.
			'flex rounded-[inherit] bg-inherit p-1',
			showPresets && stacked ? 'flex-col' : 'flex-row',
			stacked &&
				numberOfMonths > 1 &&
				'max-h-[min(560px,var(--popup-available-height,560px))] overflow-y-auto',
		)}
	>
		<!-- Presets sit beside the calendar, or below it when the months
		     stack (the calendar stays first in reading and tab order). -->
		{#if !stacked}{@render presetList()}{/if}
		<!-- 4px in from the popup's corners: the popup's bg radius keeps them
		     concentric (8px in 12px, 1px when sharp). -->
		<div class={cn(popupShape.bg, 'bg-inherit')}>
			<!-- A typed date keeps focus in its field; a trigger hands it to the day. -->
			<CalendarAny
				{...calendarProps as Record<string, unknown>}
				{...mode === 'range'
					? { mode: 'range', selected: calendarSelected }
					: { mode: 'single', selected: calendarSelected, required: true }}
				onSelect={onCalendarSelect}
				{numberOfMonths}
				orientation={numberOfMonths > 1 ? resolvedOrientation : undefined}
				{month}
				onMonthChange={(m: Date) => (month = m)}
				autoFocus={!typeable}
			/>
		</div>
		{#if stacked}{@render presetList()}{/if}
	</div>
{/snippet}

{#snippet durationNote()}
	<!-- Body size even where the time inputs grow to 16px on touch: it's a
	     note, not a field, and the smaller size keeps the row on a phone. -->
	<span
		data-slot="date-picker-duration"
		class={cn('whitespace-nowrap text-muted-foreground', sizeClasses.text)}
	>
		{formatDuration(endMinutes! - startMinutes!)}
	</span>
{/snippet}

{#snippet content()}
	<div
		bind:this={segmentsRef}
		role="group"
		aria-label={ariaLabel}
		data-slot="date-picker"
		data-variant={variant}
		data-two-rows={twoRows || undefined}
		class={cn(
			'group/date-picker relative inline-flex items-center',
			twoRows ? 'flex-wrap' : sizeClasses.control,
			sizeClasses.text,
			field
				? cn(
						'border border-border bg-transparent',
						// Two rows get more room around them than the one-row field.
						twoRows ? 'p-1' : 'p-0.5',
						shape.input,
						compact ? 'min-w-[128px]' : 'min-w-[160px]',
					)
				: '',
			disabled && 'pointer-events-none opacity-50',
			className,
		)}
		{...segmentHover.handlers}
		onfocusincapture={() => (now = new Date())}
		onpointerdowncapture={() => (now = new Date())}
		{@attach clearPresence.attach}
	>
		<FluidHoverHighlight hover={segmentHover} class={cn('z-0', innerRadius)} />
		{#if name}
			<input
				type="hidden"
				{name}
				value={formValue(
					mode === 'range' ? range : single,
					hasTime ? time : null,
					hasTimeRange ? timeRange : null,
				)}
			/>
		{/if}
		<span
			class={cn(
				'inline-flex h-full items-center',
				// A lone date field fills the box, so its hover spans the width.
				field && !timed && 'flex-1',
				twoRows && 'order-1',
			)}
			style={rowStyle}
		>
			<Popover
				open={!!open}
				onOpenChange={(next) => {
					if (!next) commitTyped();
					setOpen(next);
				}}
				kind={typeable ? 'anchor' : 'trigger'}
				anchor={typeable ? dateField : dateTrigger}
				anchorRef={typeable ? () => typedFieldRef : undefined}
				liveRef={() => segmentsRef}
				escapeBlocked={() => !!draft}
				align="start"
			>
				{@render popupContent()}
			</Popover>
		</span>
		{#if timed && !twoRows}
			<span aria-hidden="true" class="relative z-[1] mx-0.5 h-4 w-px shrink-0 bg-border"></span>
		{/if}
		{#if twoRows}
			<!-- The line between the date row and the time row. -->
			<span aria-hidden="true" class="order-3 my-1 h-px basis-full bg-border"></span>
		{/if}
		{#if timed}
			<span class={cn('inline-flex h-full items-center', twoRows && 'order-4')} style={rowStyle}>
				{#if hasTime}
					<TimeField
						{Popover}
						value={timeToMinutes(time)}
						onCommit={(m) => timeState.set(minutesToTime(m))}
						slots={daySlots}
						{hourCycle}
						{locale}
						placeholder="Time"
						label="Time"
						{disabled}
						{scope}
						index={1}
						{segmentClass}
						fallback={nowMinutes}
						prefix={clockIcon}
					/>
				{:else if hasTimeRange}
					<TimeField
						{Popover}
						value={startMinutes}
						onCommit={(m) => {
							const prevStart = startMinutes ?? m;
							const prevEnd = endMinutes ?? Math.min(m + 60, LAST_MINUTE);
							timeRangeState.set({
								start: minutesToTime(m),
								end: minutesToTime(endMinutes === null ? prevEnd : shiftEnd(prevStart, prevEnd, m)),
							});
						}}
						slots={daySlots}
						{hourCycle}
						{locale}
						placeholder="Start"
						label="Start time"
						{disabled}
						{scope}
						index={1}
						{segmentClass}
						fallback={nowMinutes}
						prefix={clockIcon}
					/>
					<TimeField
						{Popover}
						value={endMinutes}
						onCommit={(m) => {
							const start = startMinutes ?? Math.max(m - 60, 0);
							if (m <= start) return;
							timeRangeState.set({ start: minutesToTime(start), end: minutesToTime(m) });
						}}
						slots={endSlots}
						{hourCycle}
						{locale}
						placeholder="End"
						label="End time"
						{disabled}
						{scope}
						index={2}
						{segmentClass}
						fallback={(startMinutes ?? nowMinutes) + 60}
						prefix={arrowIcon}
						suffix={showDuration ? durationNote : undefined}
					/>
				{/if}
			</span>
		{/if}
		{#if clearable_}
			<button
				{@attach clearRef}
				type="button"
				aria-label="Clear"
				data-slot="date-picker-clear"
				class={cn(
					'relative z-[1] ml-auto inline-flex h-full shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:text-foreground',
					// Two rows: the clear sits right after the date it clears.
					twoRows && 'order-2 ml-0',
					'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
					compact ? 'w-6' : 'w-7',
					innerRadius,
				)}
				style:height={rowHeight}
				style={motionStyle(clearMotion)}
				{@attach motion(clearMotion)}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
				onclick={() => {
					setValue(undefined);
					draft = undefined;
					if (hasTime) timeState.set(null);
					if (hasTimeRange) timeRangeState.set(null);
				}}
			>
				<ClearIcon size={sizeClasses.icon} strokeWidth={1.5} />
			</button>
		{/if}
	</div>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render content()}</SizeProvider>
{:else}
	{@render content()}
{/if}
