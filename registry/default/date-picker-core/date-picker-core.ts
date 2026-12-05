// Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ 033f95e7
// Svelte: the parts are one `.svelte` file each; this file keeps the pure helpers, the types and
// the constants they share.
import type { Component, Snippet } from 'svelte';
import type {
	CalendarOrientation,
	CalendarProps,
	DateRange,
} from '#lib/components/ui/calendar/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';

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

// ---------------------------------------------------------------------------
// Time helpers (pure, exported for the unit tests)
// ---------------------------------------------------------------------------

const DAY_MINUTES = 24 * 60;

export const LAST_MINUTE = DAY_MINUTES - 1;

/** "HH:mm" → minutes after midnight, or null. */
export function timeToMinutes(time: string | null | undefined): number | null {
	if (!time) return null;
	const m = /^(\d{1,2}):(\d{2})$/.exec(time);
	if (!m) return null;
	const h = Number(m[1]);
	const min = Number(m[2]);
	if (h > 23 || min > 59) return null;
	return h * 60 + min;
}

/** Minutes after midnight → "HH:mm". */
export function minutesToTime(minutes: number): string {
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Reads a typed time: `1130`, `11:30`, `11.30`, `9h30`, `9h`, `930`, `9`,
 * `11:30am`, `9pm`, `12am`. A separator (`:`, `.`, `h`) may end the hour on
 * its own (`9h` is 9:00). Three bare digits read as H:MM (`123` is 1:23).
 * Returns minutes after midnight, or null when it isn't a time.
 */
export function parseTime(input: string): number | null {
	const s = input.trim().toLowerCase().replace(/\s+/g, '');
	// Hour, then minutes after a separator (optional there) or two bare digits.
	const m = /^(\d{1,2})(?:[:.h](\d{2})?|(\d{2}))?(a|am|p|pm)?$/.exec(s);
	if (!m) {
		// Three or four bare digits: "930", "1130".
		const d = /^(\d{3,4})(a|am|p|pm)?$/.exec(s);
		if (!d) return null;
		const digits = d[1].padStart(4, '0');
		return parseTime(`${digits.slice(0, 2)}:${digits.slice(2)}${d[2] ?? ''}`);
	}
	let h = Number(m[1]);
	const minutes = m[2] ?? m[3];
	const min = minutes === undefined ? 0 : Number(minutes);
	const suffix = m[4];
	if (min > 59) return null;
	if (suffix) {
		if (h < 1 || h > 12) return null;
		const pm = suffix.startsWith('p');
		if (h === 12) h = pm ? 12 : 0;
		else if (pm) h += 12;
	} else if (h > 23) {
		return null;
	}
	return h * 60 + min;
}

/** `15min`, `1h`, `1h 15min`. */
export function formatDuration(minutes: number): string {
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	if (h === 0) return `${m}min`;
	if (m === 0) return `${h}h`;
	return `${h}h ${m}min`;
}

// Formatters are costly to build (each reads the locale's data) and a table
// of date cells built several per cell on every render: one per locale and
// option set, kept.
const DATE_FORMATS = new Map<string, Intl.DateTimeFormat>();
function dateFormat(locale?: string, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
	const key = `${locale ?? ''}|${options ? JSON.stringify(options) : ''}`;
	let format = DATE_FORMATS.get(key);
	if (!format) {
		format = new Intl.DateTimeFormat(locale, options);
		DATE_FORMATS.set(key, format);
	}
	return format;
}

/** 12 or 24 hours: the override, else the locale's own clock. */
export function resolveHourCycle(locale?: string, override?: 12 | 24): 12 | 24 {
	if (override) return override;
	const cycle = dateFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
	return cycle === 'h11' || cycle === 'h12' ? 12 : 24;
}

/** Minutes after midnight as the locale shows a time: `11:00` or `11:00 AM`. */
export function formatTime(minutes: number, hourCycle: 12 | 24, locale?: string): string {
	const date = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
	return dateFormat(locale, {
		hour: hourCycle === 12 ? 'numeric' : '2-digit',
		minute: '2-digit',
		hourCycle: hourCycle === 12 ? 'h12' : 'h23',
	}).format(date);
}

/** Changing the start keeps the duration: the end moves with it, and
 *  stops at the end of the day. */
export function shiftEnd(prevStart: number, prevEnd: number, nextStart: number): number {
	const duration = Math.max(prevEnd - prevStart, 0);
	return Math.min(nextStart + duration, LAST_MINUTE);
}

export interface TimeSlot {
	minutes: number;
	/** Minutes after the range start, for an end list. */
	duration?: number;
}

/** Start (or single) slots: the whole day in `step` minutes. End slots:
 *  from one step after `after` to the end of the same day. */
export function buildSlots(step: number, after?: number): TimeSlot[] {
	const slots: TimeSlot[] = [];
	const safeStep = Math.max(1, Math.round(step));
	if (after === undefined) {
		for (let t = 0; t < DAY_MINUTES; t += safeStep) slots.push({ minutes: t });
		return slots;
	}
	for (let t = after + safeStep; t <= LAST_MINUTE; t += safeStep) {
		slots.push({ minutes: t, duration: t - after });
	}
	if (slots.length === 0 && after < LAST_MINUTE) {
		slots.push({ minutes: LAST_MINUTE, duration: LAST_MINUTE - after });
	}
	return slots;
}

/** The slot nearest a time, by index. */
export function nearestSlotIndex(slots: TimeSlot[], minutes: number): number {
	let best = -1;
	let bestDistance = Infinity;
	slots.forEach((slot, i) => {
		const d = Math.abs(slot.minutes - minutes);
		if (d < bestDistance) {
			best = i;
			bestDistance = d;
		}
	});
	return best;
}

// ---------------------------------------------------------------------------
// Date labels (exported for the unit tests)
// ---------------------------------------------------------------------------

export interface LabelPart {
	type: Intl.DateTimeFormatPartTypes;
	value: string;
}

export function singleLabelOptions(withYear: boolean): Intl.DateTimeFormatOptions {
	return {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		...(withYear ? { year: 'numeric' } : {}),
	};
}

export function rangeLabelOptions(withYear: boolean): Intl.DateTimeFormatOptions {
	return { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) };
}

/** A date's label as parts, in the locale's order. */
export function labelParts(
	date: Date,
	locale: string | undefined,
	options: Intl.DateTimeFormatOptions,
) {
	const parts = dateFormat(locale, options).formatToParts(date);
	return parts.map((part, i): LabelPart =>
		// Drop the comma English puts after the weekday: "Wed Oct 21".
		part.type === 'literal' && parts[i - 1]?.type === 'weekday'
			? { type: part.type, value: part.value.replace(',', '') }
			: { type: part.type, value: part.value },
	);
}

/** `Wed Oct 21`, or `Wed Oct 21, 2027` outside the current year. */
export function formatDateLabel(date: Date, locale?: string, now = new Date()): string {
	const withYear = date.getFullYear() !== now.getFullYear();
	return labelParts(date, locale, singleLabelOptions(withYear))
		.map((part) => part.value)
		.join('');
}

/** `Oct 21 → Oct 24`, with years when the range leaves the current year. */
export function formatRangeLabel(range: DateRange, locale?: string, now = new Date()): string {
	if (!range.from) return '';
	const withYear = rangeWithYear(range, now);
	const fmt = dateFormat(locale, rangeLabelOptions(withYear));
	if (!range.to) return `${fmt.format(range.from)} →`;
	return `${fmt.format(range.from)} → ${fmt.format(range.to)}`;
}

/** Month names to month index, long and short, in the locale and in
 *  English (a typed "nov" works whatever the locale). */
function monthNames(locale?: string): Map<string, number> {
	const names = new Map<string, number>();
	for (const loc of [locale, 'en']) {
		for (const month of ['long', 'short'] as const) {
			const fmt = dateFormat(loc, { month });
			for (let m = 0; m < 12; m++) {
				const name = fmt
					.format(new Date(2000, m, 1))
					.toLowerCase()
					.replace(/\.$/, '');
				if (!names.has(name)) names.set(name, m);
			}
		}
	}
	return names;
}

/** Whether the locale writes the month before the day in numeric dates. */
function monthFirst(locale?: string) {
	const parts = dateFormat(locale).formatToParts(new Date(2000, 10, 22));
	return parts.findIndex((p) => p.type === 'month') < parts.findIndex((p) => p.type === 'day');
}

function validDate(year: number, month: number, day: number): Date | null {
	const date = new Date(year, month, day);
	return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
		? date
		: null;
}

/** One typed day: "today", "yesterday", "tomorrow", "2026-11-04", "11/4",
 *  "4/11/26" (the locale's order), "Nov 4", "4 November 2026", the label's
 *  own "Wed Nov 4". No year means this year. Null when it isn't a day. */
function parseDay(text: string, locale: string | undefined, now: Date): Date | null {
	const t = text.trim().toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ');
	if (!t) return null;
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	if (t === 'today') return today;
	if (t === 'yesterday')
		return new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
	if (t === 'tomorrow') return new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
	let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
	if (m) return validDate(+m[1], +m[2] - 1, +m[3]);
	m = t.match(/^(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2}|\d{4}))?$/);
	if (m) {
		const [a, b] = [+m[1], +m[2]];
		const year = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : now.getFullYear();
		return monthFirst(locale) ? validDate(year, a - 1, b) : validDate(year, b - 1, a);
	}
	// Words: a month name (or its first 3+ letters), a day, maybe a year; a
	// weekday name is skipped.
	const names = monthNames(locale);
	let month = -1;
	let day = -1;
	let year = now.getFullYear();
	for (const raw of t.split(' ')) {
		const word = raw.replace(/\.$/, '').replace(/^(\d+)(st|nd|rd|th)$/, '$1');
		if (/^\d{4}$/.test(word)) year = +word;
		else if (/^\d{1,2}$/.test(word)) day = +word;
		else if (month < 0 && word.length >= 3) {
			for (const [name, index] of names) {
				if (name.startsWith(word)) {
					month = index;
					break;
				}
			}
		}
	}
	return month >= 0 && day > 0 ? validDate(year, month, day) : null;
}

/**
 * A typed date or range, for a DatePicker with `typeable`. Range mode reads
 * two days joined by "→", "to", or a spaced dash ("Nov 4 - Nov 11"), in
 * either order, and one day as a one-day range. Null when it doesn't parse.
 */
export function parseDateInput(
	text: string,
	mode: 'single' | 'range',
	locale?: string,
	now = new Date(),
): Date | DateRange | null {
	if (mode === 'single') return parseDay(text, locale, now);
	const sides = text.split(/\s*(?:→|->|–|—|\bto\b|\s-\s)\s*/i).filter((side) => side.trim() !== '');
	if (sides.length === 1) {
		const day = parseDay(sides[0], locale, now);
		return day ? { from: day, to: day } : null;
	}
	if (sides.length !== 2) return null;
	const a = parseDay(sides[0], locale, now);
	const b = parseDay(sides[1], locale, now);
	if (!a || !b) return null;
	return a <= b ? { from: a, to: b } : { from: b, to: a };
}

/** `2026-10-21`, from the date's local parts (not UTC). */
function isoDate(date: Date) {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The hidden input's value for `name` (exported for the unit tests). */
export function formValue(
	value: Date | DateRange | undefined,
	time?: string | null,
	timeRange?: TimeRange | null,
): string {
	if (value instanceof Date) {
		const day = isoDate(value);
		if (timeRange) return `${day}T${timeRange.start}/${day}T${timeRange.end}`;
		return time ? `${day}T${time}` : day;
	}
	if (value?.from && value.to) return `${isoDate(value.from)}/${isoDate(value.to)}`;
	return '';
}

export function rangeWithYear(range: DateRange, now: Date) {
	const year = now.getFullYear();
	return (
		(!!range.from && range.from.getFullYear() !== year) ||
		(!!range.to && range.to.getFullYear() !== year)
	);
}

/**
 * The label's widest form, part by part: every weekday name stacked in one
 * cell, every month name in another, a two-digit day, the rest as written.
 * Laid out invisibly under the label, it fixes the trigger's width for any
 * date in that format, in any locale and font. Exported for the unit test.
 */
export function widestLabelParts(
	sample: LabelPart[],
	locale: string | undefined,
	options: Intl.DateTimeFormatOptions,
): string[][] {
	const fmt = dateFormat(locale, options);
	const pick = (date: Date, type: Intl.DateTimeFormatPartTypes) =>
		fmt.formatToParts(date).find((part) => part.type === type)?.value ?? '';
	const weekdays = Array.from({ length: 7 }, (_, i) => pick(new Date(2026, 0, 4 + i), 'weekday'));
	const months = Array.from({ length: 12 }, (_, m) => pick(new Date(2026, m, 28), 'month'));
	// Digits are tabular in the label, so any two-digit day is the widest.
	const day = [pick(new Date(2026, 0, 28), 'day')];
	return sample.map((part) =>
		part.type === 'weekday'
			? [...new Set(weekdays)]
			: part.type === 'month'
				? [...new Set(months)]
				: part.type === 'day'
					? day
					: [part.value],
	);
}

// ---------------------------------------------------------------------------
// Popover contract: what a flavor file provides
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Popover contract: what a flavor file provides
// ---------------------------------------------------------------------------

/** Svelte: what an anchor snippet gets: the props to spread on its element (a trigger's from the
 *  popover primitive; none for a field). */
export type DatePickerAnchorProps = Record<string, unknown>;

export interface DatePickerPopoverProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** "trigger": the anchor is a button that toggles the popover, and focus
	 *  moves inside on open (the date). "anchor": the anchor is a field that
	 *  only positions the popover and keeps focus (a time). */
	kind: 'trigger' | 'anchor';
	/** The trigger button, or the field to anchor to.
	 *  Svelte: a snippet that spreads the props it gets on its element (React: an element). */
	anchor: Snippet<[props: DatePickerAnchorProps]>;
	/** The field, for kind "anchor": presses on it are not outside presses.
	 *  Svelte: a getter (React: a ref). */
	anchorRef?: () => HTMLElement | null | undefined;
	/** What stays live while the popover shields the page: the picker's row
	 *  of segments, so a press on a sibling segment still lands. Svelte: a getter. */
	liveRef?: () => HTMLElement | null | undefined;
	/** True while Escape belongs to the content (a range pick to undo). */
	escapeBlocked?: () => boolean;
	align?: 'start' | 'center' | 'end';
	class?: string;
	children: Snippet;
}

/** Svelte: the flavor's popover, a component (React: a ComponentType). */
export type DatePickerPopoverComponent = Component<DatePickerPopoverProps>;

// ---------------------------------------------------------------------------
// Segments: one small fluid hover scope across the trigger's parts
// ---------------------------------------------------------------------------

export interface SegmentScope {
	registerItem: UseFluidHoverReturn['registerItem'];
	/** The row of segments, kept live while one of their popovers is open.
	 *  Svelte: a getter (React: a ref). */
	groupRef: () => HTMLElement | null | undefined;
}

// ---------------------------------------------------------------------------
// Presets
// ---------------------------------------------------------------------------

export interface DatePickerPreset {
	label: string;
	range: DateRange;
}

export function sameDay(a?: Date, b?: Date) {
	return !!a && !!b && a.toDateString() === b.toDateString();
}

// ---------------------------------------------------------------------------
// DatePicker
// ---------------------------------------------------------------------------

export interface TimeRange {
	/** "HH:mm" */
	start: string;
	/** "HH:mm", later the same day. */
	end: string;
}

export type CalendarPassThrough = Omit<
	CalendarProps,
	| 'mode'
	| 'selected'
	| 'onSelect'
	| 'numberOfMonths'
	| 'orientation'
	| 'month'
	| 'onMonthChange'
	| 'size'
>;

export interface DatePickerBaseProps {
	/** "outline" matches Select; "ghost" is inline text with a hover fill. */
	variant?: 'outline' | 'ghost';
	/** Pins the trigger and popovers to one step of the size ladder. */
	size?: SizeVariant;
	placeholder?: string;
	/** Disables the whole picker. */
	disabled?: boolean;
	/** Shows a clear button once a value is set (field only). Default true. */
	clearable?: boolean;
	/** Sizes the date to the label it shows rather than the widest one it
	 *  could show. Off by default, so picking a date never moves what follows;
	 *  on for a trigger inside something that already springs to its content
	 *  (a filter chip), where the reserved room reads as a gap. */
	fitLabel?: boolean;
	/** Lets the date be typed as well as picked: the date becomes a field
	 *  ("Nov 4", "11/4", "2026-11-04", "today", a range as "Nov 4 → Nov 11"),
	 *  previewed in the calendar as it parses and set on Enter or when focus
	 *  leaves; anything that doesn't parse goes back to the date it had. */
	typeable?: boolean;
	/** Months in the date popover. Default 1 for single, 2 for range. */
	numberOfMonths?: 1 | 2;
	orientation?: CalendarOrientation;
	/** Props for the calendar inside: booked, available, disabled, cellSize,
	 *  showWeekNumber, weekStartsOn, locale and the rest. */
	calendarProps?: Partial<CalendarPassThrough>;
	/** Controls the date popover. Svelte: bindable (`bind:open`). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** One time on the same day. `null` shows an empty field.
	 *  Svelte: bindable (`bind:time`); the field shows when `time` or
	 *  `defaultTime` is set, null included (upstream checks for the key). */
	time?: string | null;
	defaultTime?: string | null;
	onTimeChange?: (time: string | null) => void;
	/** A start → end time on the same day, with the duration shown.
	 *  Svelte: bindable (`bind:timeRange`); shown when it or its default is set. */
	timeRange?: TimeRange | null;
	defaultTimeRange?: TimeRange | null;
	onTimeRangeChange?: (range: TimeRange | null) => void;
	/** Minutes between slots. Default 15. */
	step?: number;
	/** 12 or 24 hours. Default: the locale's clock. */
	hourCycle?: 12 | 24;
	/** BCP 47 locale for labels and times. Default: the browser's. */
	locale?: string;
	class?: string;
	/** The date trigger's id, for a `<label htmlFor>`. */
	id?: string;
	/** Names the group for screen readers, read before the date. */
	'aria-label'?: string;
	/**
	 * Submits the value with a native form through a hidden input, in ISO 8601
	 * local time: `2026-10-21`, `2026-10-21T11:00` with a time, and two of
	 * those joined by `/` for a range or a start and end time. Empty until the
	 * value is complete.
	 */
	name?: string;
}

export interface DatePickerSingleProps extends DatePickerBaseProps {
	mode?: 'single';
	/** Svelte: bindable (`bind:value`). */
	value?: Date | undefined;
	defaultValue?: Date | undefined;
	onValueChange?: (date: Date | undefined) => void;
	presets?: never;
}

export interface DatePickerRangeProps extends DatePickerBaseProps {
	mode: 'range';
	/** Svelte: bindable (`bind:value`). */
	value?: DateRange | undefined;
	defaultValue?: DateRange | undefined;
	onValueChange?: (range: DateRange | undefined) => void;
	/** Ranges listed beside the calendar. Off by default. */
	presets?: DatePickerPreset[];
}

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

/** The core's props: a flavor passes its popover. */
export type DatePickerCoreProps = DatePickerProps & { Popover: DatePickerPopoverComponent };

/** How long a single pick stays on screen before the popover closes, so the
 *  selected day's fill is seen landing. */
export const pickAckMs = 200;
export const PRESETS_WIDTH = 152;

export type { DateRange };
