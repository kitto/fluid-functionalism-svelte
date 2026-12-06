// Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7
// Svelte: the parts are one `.svelte` file each; this file keeps the pure helpers, the constants
// and the contexts they share.
import { getContext, setContext, type Snippet } from 'svelte';
import {
	dateMatchModifiers,
	type DateRange,
	type DayPickerProps,
	type Matcher,
} from '#lib/day-picker/index.js';
import { spring } from '#lib/springs.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';

// ---------------------------------------------------------------------------
// Calendar
//
// DayPicker owns the date math, the roving tabindex, the grid keys
// (arrows, PageUp/PageDown, Home/End), locale and selection rules. Every
// part it renders is replaced here by a div with the matching ARIA role, so
// the grid lays out with flex instead of table rules and one fluid hover
// scope can span both months. DayPicker's own `animate` stays off: the
// month slide below is ours.
// ---------------------------------------------------------------------------

export type CalendarOrientation = 'auto' | 'horizontal' | 'vertical';

/** Days since the epoch for a local calendar date. Comparing these instead
 *  of Date objects keeps every range check free of time-of-day and DST. */
export function dayNumber(date: Date) {
	return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

export function addDays(date: Date, days: number) {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/**
 * The three day matchers, mapped onto what DayPicker understands. `booked`
 * and every day outside `available` join `disabled`, so none of them can be
 * picked or focused; `booked` also stays a modifier of its own for the
 * line-through and the accessible label. Exported for the unit test.
 */
export function resolveDayMatchers({
	booked,
	available,
	disabled,
}: {
	booked?: Matcher | Matcher[];
	available?: Matcher | Matcher[];
	disabled?: Matcher | Matcher[];
}) {
	// A Matcher[] and a Date[] both read as "any of these", so arrays flatten.
	const flat = (m: Matcher | Matcher[] | undefined): Matcher[] =>
		m === undefined ? [] : Array.isArray(m) ? m : [m];
	const outside: Matcher[] =
		available === undefined ? [] : [(date: Date) => !dateMatchModifiers(date, available)];
	const unavailable = [...flat(disabled), ...outside];
	const list = [...flat(booked), ...unavailable];
	return {
		disabled: list,
		modifiers: {
			booked: booked ?? false,
			unavailable: unavailable.length > 0 ? unavailable : false,
		} as Record<string, Matcher | Matcher[]>,
	};
}

/** ISO 8601 week numbers by default: they need a Monday start, so the
 *  Monday start comes with them unless the caller picked a Sunday week, in
 *  which case the locale's own numbering applies. Exported for the test. */
export function resolveWeekNumbering(
	showWeekNumber: boolean | undefined,
	weekStartsOn: DayPickerProps['weekStartsOn'],
	ISOWeek: boolean | undefined,
) {
	if (ISOWeek !== undefined) return ISOWeek;
	if (!showWeekNumber) return false;
	return weekStartsOn === undefined || weekStartsOn === 1;
}

// ---------------------------------------------------------------------------
// Contexts
// ---------------------------------------------------------------------------

export interface CalendarContextValue {
	compact: boolean;
	fill: boolean;
	pill: boolean;
	sharp: boolean;
	mode: 'single' | 'range';
	/** Single mode: the selected day number. */
	selectedDay: number | null;
	/** Range mode: the committed range. */
	range: DateRange | undefined;
	/** A range whose start is picked and whose end is not yet. */
	picking: boolean;
	/** Everything that can't be picked, for the preview's booked-day check. */
	disabledMatchers: Matcher[];
	orientation: 'horizontal' | 'vertical';
	numberOfMonths: number;
	outsideHidden: boolean;
	showWeekNumber: boolean;
	/** DayPicker's autoFocus: the first focus is the script's, not a key's. */
	autoFocus: boolean;
	/** The caller's hideNavigation / disableNavigation (DayPicker's own nav
	 *  is always hidden; the captions render ours). */
	navHidden: boolean;
	/** Extra content under each day's number (a price, a count). */
	dayDetail?: CalendarDayDetail;
	/** Svelte: draws the detail, for upstream's ReactNode. */
	dayDetailContent?: CalendarDayDetailContent;
}

const CalendarContext = Symbol('CalendarContext');

/** Svelte: the value is a live object, each property reading the Calendar's current state. */
export function setCalendarContext(value: CalendarContextValue) {
	setContext(CalendarContext, value);
}

export function useCalendarContext() {
	const ctx = getContext<CalendarContextValue | undefined>(CalendarContext);
	if (!ctx) throw new Error('Calendar parts must be inside <Calendar>');
	return ctx;
}

export interface GridContextValue {
	registerItem: UseFluidHoverReturn['registerItem'];
	gridStart: number;
	/** The band to draw: committed, or start → hovered day while picking. */
	band: { from: number; to: number } | null;
	/** The day the pointer or focus proposes as the end, while picking. */
	previewEnd: number | null;
	direction: number;
	reduceMotion: boolean;
	/** Side by side months: how far one month travels on a month change (its
	 *  width plus the gap), so the grids move as one strip. Null otherwise. */
	stride: number | null;
	/** Two months stacked: the slide and the chevrons go up and down. */
	stacked: boolean;
	/** Side by side, the most week rows among the months on screen: every
	 *  month takes that height, so none resizes in the middle of a slide. */
	sharedRows: number | null;
	/** The day a range end was just committed on: it takes the gliding
	 *  highlight's fill in the same frame, with no fade. */
	committedEnd: number | null;
	/** A committed range a new pick just replaced: its band and ends fade
	 *  out instead of vanishing. `id` restarts the fade for each one. */
	ghost: { from: number; to: number; id: number } | null;
}

const GridContext = Symbol('CalendarGridContext');

export function setGridContext(value: GridContextValue) {
	setContext(GridContext, value);
}

export function useGridContext() {
	const ctx = getContext<GridContextValue | undefined>(GridContext);
	if (!ctx) throw new Error('Calendar parts must be inside <Calendar>');
	return ctx;
}

export interface MonthContextValue {
	calendarMonth: import('#lib/day-picker/index.js').CalendarMonth;
	displayIndex: number;
}

const MonthContext = Symbol('CalendarMonthContext');

export function setMonthContext(value: MonthContextValue) {
	setContext(MonthContext, value);
}

export function useMonthContext() {
	return getContext<MonthContextValue | undefined>(MonthContext) ?? null;
}

/**
 * True for a month panel that is sliding out of one slot while the same month
 * slides into the neighbouring slot. Both copies share a path, and their
 * translucent range bands and text would stack into a darker blink, so the
 * outgoing copy hides and the incoming one carries the month.
 * Svelte: a plain function over the months on screen (upstream's hook reads them from
 * useDayPicker).
 */
export function shownElsewhere(
	months: readonly { date: Date }[],
	monthTime: number,
	present: boolean,
	stride: number | null,
) {
	return !present && stride !== null && months.some((m) => m.date.getTime() === monthTime);
}

export const INDEX_ATTR = 'data-calendar-index';

/**
 * A month change. Side by side: every grid travels a full stride, so the
 * month leaving the right slot and the same month entering the left slot
 * share one path and read as one strip sliding under the clip. One month:
 * the same slide over a third of the stride, crossfading where the two
 * meet. `custom` is the direction of travel, read from AnimatePresence so
 * an exiting panel always gets the latest one.
 */
const SINGLE_MONTH_TRAVEL = 1 / 3;

export function slideVariants(
	offset: number,
	stride: number | null,
	axis: 'x' | 'y' = 'x',
	single = false,
) {
	const carousel = stride !== null && offset > 0;
	const distance = carousel ? (single ? stride * SINGLE_MONTH_TRAVEL : stride) : offset;
	// Full-stride grids hand over in one path; shorter travel overlaps them.
	const solid = carousel && !single;
	const exitTransition = carousel ? spring.moderate : spring.moderate.exit;
	// Stacked months travel up and down, like the layout they sit in.
	const at = (v: number) => (axis === 'x' ? { x: v } : { y: v });
	return {
		enter: (d: number) => ({ opacity: solid ? 1 : 0, ...at(d * distance) }),
		center: { opacity: 1, x: 0, y: 0, transition: spring.moderate },
		exit: (d: number) => ({
			opacity: solid ? 1 : 0,
			...at(-d * distance),
			transition: exitTransition,
		}),
	};
}
/** One day column: the cell size, or the measured column when the months
 *  fill their container (see the grid). The chevrons take one each. */
export const COL = 'var(--calendar-col, var(--cell-size))';
/** The week-number column: narrower than a day, so the numbers sit close
 *  to the days instead of floating in a full cell. */
export const WEEK_COL_RATIO = 0.75;
export const WEEK_COL = 'calc(var(--cell-size) * 0.75)';

/**
 * The stacked strip's mask, the scroll-fade recipe twice over. Top: nothing
 * shows above the first caption row (the strip reaches up through the 16px
 * gap to the weekday row, which stays empty), then content fades in over a
 * quarter cell, ending just above the title's cap height. Bottom: content
 * fades over the 24px the strip reaches past the last week (only padding at
 * rest, so nothing on screen dims). A month sliding out either way dissolves
 * there instead of being cut. The chevrons sit in a hole that hides
 * everything from their left edge (16px fade beyond it) down to the 4px
 * margin under their row (faded across it, so the first week stays whole),
 * so a month sliding up goes under them instead of showing through. The hole
 * is the left-fade and bottom-fade gradients intersected, subtracted from
 * the fade.
 * Svelte: a CSS declaration string, for React's style object.
 */
const STACKED_NAV_WIDTH = `calc(${COL} * 2)`;
export const stackedStripMask: string = (() => {
	const fade =
		'linear-gradient(to bottom, transparent calc(var(--strip-clip-top) + 16px), #000 calc(var(--strip-clip-top) + 16px + var(--cell-size) / 4), #000 calc(100% - 24px), transparent)';
	const holeLeft = 'linear-gradient(to left, #000 calc(100% - 16px), transparent)';
	const holeBottom = 'linear-gradient(to bottom, #000 calc(100% - 4px), transparent)';
	// The caption row and its 4px margin: the first week below stays whole.
	const holeSize = `calc(${STACKED_NAV_WIDTH} + 16px) calc(var(--cell-size) + 4px)`;
	return [
		`mask-image: ${fade}, ${holeLeft}, ${holeBottom}`,
		`mask-size: 100% 100%, ${holeSize}, ${holeSize}`,
		// The hole starts at the first caption row, below the strip's 16px reach.
		'mask-position: 0 0, right 4px top 16px, right 4px top 16px',
		'mask-repeat: no-repeat',
		'mask-composite: subtract, intersect',
	].join('; ');
})();

/**
 * The side-by-side strip's mask: content fades over 8px at the outer edges.
 * The strip reaches 8px past the months on both sides, so at rest the fade
 * covers only that margin and nothing on screen is dimmed; a month sliding
 * out dissolves there instead of being cut.
 */
export const sideStripMask: string = (() => {
	const mask =
		'linear-gradient(to right, transparent, #000 8px, #000 calc(100% - 8px), transparent)';
	return `mask-image: ${mask}; -webkit-mask-image: ${mask}`;
})();

/** Parts the pointer passes over without lighting a day (captions, the
 *  weekday row, week numbers, booked days). */
export const INERT_ATTR = 'data-calendar-inert';
export const MONTH_GAP = 24;
export const CALENDAR_PAD = 8;

export function isDisabledDay(el: HTMLElement) {
	return (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true';
}

/** Mask for a side-by-side caption layer: transparent under the chevron
 *  (one day column, after the week numbers on the left), then a 24px ramp to
 *  opaque, toward `to`. */
export function captionFade(to: 'left' | 'right', weekNumbers: boolean) {
	const nav = to === 'right' && weekNumbers ? `calc(${WEEK_COL} + ${COL})` : COL;
	return `linear-gradient(to ${to}, transparent ${nav}, #000 calc(${nav} + 24px))`;
}

/** The single-month caption layer's mask: clear past the right edge and
 *  under the chevron pair (a day column each), then a 24px ramp. */
export function oneUpCaptionFade(stride: number, noNav: boolean) {
	const clear = noNav ? `${stride}px` : `calc(${stride}px + ${COL} * 2)`;
	return `linear-gradient(to left, transparent ${clear}, #000 calc(${clear} + 24px))`;
}

// ---------------------------------------------------------------------------
// Calendar (root) props
// ---------------------------------------------------------------------------

/**
 * Extra content under a day's number. Svelte: a string, or a snippet that takes the date, for
 * upstream's function returning a ReactNode; return null (or an empty string) for none.
 */
/** Svelte: the text under a day's number, or null for none. To style it, pass `dayDetailContent`. */
export type CalendarDayDetail = (date: Date) => string | number | null | undefined | false;

/** Svelte: draws a day's detail (the text `dayDetail` returned) in place of the plain text. */
export type CalendarDayDetailContent = Snippet<[detail: string | number, date: Date]>;

type PassThrough = Omit<
	DayPickerProps,
	| 'mode'
	| 'selected'
	| 'onSelect'
	| 'required'
	| 'disabled'
	| 'numberOfMonths'
	| 'showOutsideDays'
	| 'animate'
	| 'min'
	| 'max'
	| 'excludeDisabled'
	| 'resetOnSelect'
>;

export interface CalendarBaseProps extends PassThrough {
	/** Days that are taken: unavailable, struck through, and announced as
	 *  booked. Any DayPicker matcher. */
	booked?: Matcher | Matcher[];
	/** When set, every day it does NOT match is unavailable. */
	available?: Matcher | Matcher[];
	/** Days that can't be picked (`{ before: today }` for the past). */
	disabled?: Matcher | Matcher[];
	/** 1 or 2 months side by side or stacked. */
	numberOfMonths?: 1 | 2;
	/** Two months: side by side, stacked, or side by side when the container
	 *  fits both. Default "auto". */
	orientation?: CalendarOrientation;
	/** Cell size in px. Default 36, or 32 at the compact size. */
	cellSize?: number;
	/**
	 * Extra content under each day's number, such as a price: return a short
	 * string or node, or null for none. Set a taller `cellSize` (56 and up) to
	 * give it room. Screen readers read it after the date (aria-describedby).
	 * Keep it a pure function of the date: its result is memoized per day
	 * until the function itself changes, so data it reads from outside (a ref,
	 * a mutated map) needs a new function to show up.
	 */
	dayDetail?: CalendarDayDetail;
	/**
	 * Svelte: draws the detail `dayDetail` returned, for a styled node (upstream's
	 * function returns a ReactNode). Takes the detail and the date.
	 */
	dayDetailContent?: CalendarDayDetailContent;
	/** Stretch the columns to the container's width; `cellSize` then caps
	 *  the row height. */
	fill?: boolean;
	/** Days of the neighbouring months. Default true for 1 month, always off
	 *  for 2 so no date shows twice. */
	showOutsideDays?: boolean;
	/** Pins the calendar to one step of the size ladder. */
	size?: SizeVariant;
}

export interface CalendarSingleProps extends CalendarBaseProps {
	mode?: 'single';
	/** Svelte: bindable. Without `onSelect`, a pick writes it back (`bind:selected`). */
	selected?: Date | undefined;
	onSelect?: (date: Date | undefined) => void;
	required?: boolean;
}

export interface CalendarRangeProps extends CalendarBaseProps {
	mode: 'range';
	/** Svelte: bindable. Without `onSelect`, a pick writes it back (`bind:selected`). */
	selected?: DateRange | undefined;
	onSelect?: (range: DateRange | undefined) => void;
	required?: boolean;
	/** Fewest nights a range may span. */
	min?: number;
	/** Most nights a range may span. */
	max?: number;
}

export type CalendarProps = CalendarSingleProps | CalendarRangeProps;
