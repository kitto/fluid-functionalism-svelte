// Ported from gpbl/react-day-picker packages/react-day-picker/src/types/shared.ts @ v10.0.2 (MIT, see index.ts)
import type { Component } from "svelte";
import type * as components from "../components/props.js";
import type {
  formatCaption,
  formatDay,
  formatMonthDropdown,
  formatWeekdayName,
  formatWeekNumber,
  formatWeekNumberHeader,
  formatYearDropdown,
} from "../formatters/index.js";
import type {
  labelDayButton,
  labelGrid,
  labelGridcell,
  labelMonthDropdown,
  labelNav,
  labelNext,
  labelPrevious,
  labelWeekday,
  labelWeekNumber,
  labelWeekNumberHeader,
  labelYearDropdown,
} from "../labels/index.js";
import type { Animation, DayFlag, SelectionState, UI } from "../UI.js";

/**
 * Selection modes supported by DayPicker.
 *
 * - `single`: Select a single day.
 * - `multiple`: Select multiple days.
 * - `range`: Select a range of days.
 *
 * @see https://daypicker.dev/docs/selection-modes
 */
export type Mode = "single" | "multiple" | "range";

/**
 * Inline styles. Svelte: a CSS declaration string (`"color: red; width: 2px"`), for React's
 * `CSSProperties` object. Two styles merge by joining them, later declarations winning.
 */
export type CSSProperties = string;

/**
 * The components that can be customized using the `components` prop.
 *
 * @see https://daypicker.dev/guides/custom-components
 */
export type CustomComponents = {
  /** Render the chevron icon used in the navigation buttons and dropdowns. */
  Chevron: Component<components.ChevronProps>;
  /** Render the caption label of the month grid. */
  CaptionLabel: Component<components.CaptionLabelProps>;
  /** Render the day cell in the month grid. */
  Day: Component<components.DayProps>;
  /** Render the button containing the day in the day cell. */
  DayButton: Component<components.DayButtonProps>;
  /** Render the dropdown element to select years and months. */
  Dropdown: Component<components.DropdownProps>;
  /** Render the container of the dropdowns. */
  DropdownNav: Component<components.DropdownNavProps>;
  /** Render the footer element announced by screen readers. */
  Footer: Component<components.FooterProps>;
  /** Render the container of the MonthGrid. */
  Month: Component<components.MonthProps>;
  /** Render the caption of the month grid. */
  MonthCaption: Component<components.MonthCaptionProps>;
  /** Render the grid of days in a month. */
  MonthGrid: Component<components.MonthGridProps>;
  /** Wrapper of the month grids. */
  Months: Component<components.MonthsProps>;
  /** Render the navigation element with the next and previous buttons. */
  Nav: Component<components.NavProps>;
  /** Render the `<option>` HTML element in the dropdown. */
  Option: Component<components.OptionProps>;
  /** Render the previous month button element in the navigation. */
  PreviousMonthButton: Component<components.PreviousMonthButtonProps>;
  /** Render the next month button element in the navigation. */
  NextMonthButton: Component<components.NextMonthButtonProps>;
  /** Render the root element of the calendar. */
  Root: Component<components.RootProps>;
  /** Render the select element in the dropdowns. */
  Select: Component<components.SelectProps>;
  /** Render the weeks section in the month grid. */
  Weeks: Component<components.WeeksProps>;
  /** Render the week rows. */
  Week: Component<components.WeekProps>;
  /** Render the weekday name in the header. */
  Weekday: Component<components.WeekdayProps>;
  /** Render the row containing the week days. */
  Weekdays: Component<components.WeekdaysProps>;
  /** Render the cell with the number of the week. */
  WeekNumber: Component<components.WeekNumberProps>;
  /** Render the header of the week number column. */
  WeekNumberHeader: Component<components.WeekNumberHeaderProps>;
  /** Render the dropdown for selecting months. */
  MonthsDropdown: Component<components.MonthsDropdownProps>;
  /** Render the dropdown for selecting years. */
  YearsDropdown: Component<components.YearsDropdownProps>;
};

/** Represents a map of formatters used to render localized content. */
export type Formatters = {
  /** Format the caption of a month grid. */
  formatCaption: typeof formatCaption;
  /** Format the day in the day cell. */
  formatDay: typeof formatDay;
  /** Format the label in the month dropdown. */
  formatMonthDropdown: typeof formatMonthDropdown;
  /** Format the week number. */
  formatWeekNumber: typeof formatWeekNumber;
  /** Format the header of the week number column. */
  formatWeekNumberHeader: typeof formatWeekNumberHeader;
  /** Format the week day name in the header. */
  formatWeekdayName: typeof formatWeekdayName;
  /** Format the label in the year dropdown. */
  formatYearDropdown: typeof formatYearDropdown;
};

/** A map of functions to translate ARIA labels for various elements. */
export type Labels = {
  /** The label for the navigation toolbar. */
  labelNav: typeof labelNav;
  /** The label for the month grid. */
  labelGrid: typeof labelGrid;
  /** The label for the gridcell, when the calendar is not interactive. */
  labelGridcell: typeof labelGridcell;
  /** The label for the month dropdown. */
  labelMonthDropdown: typeof labelMonthDropdown;
  /** The label for the year dropdown. */
  labelYearDropdown: typeof labelYearDropdown;
  /** The label for the "next month" button. */
  labelNext: typeof labelNext;
  /** The label for the "previous month" button. */
  labelPrevious: typeof labelPrevious;
  /** The label for the day button. */
  labelDayButton: typeof labelDayButton;
  /** The label for the weekday. */
  labelWeekday: typeof labelWeekday;
  /** The label for the week number. */
  labelWeekNumber: typeof labelWeekNumber;
  /** The label for the column of week numbers. */
  labelWeekNumberHeader: typeof labelWeekNumberHeader;
};

/**
 * A value or a function that matches specific days.
 *
 * @example
 *   // Match weekends and specific holidays
 *   const matcher: Matcher = [
 *     { dayOfWeek: [0, 6] }, // Weekends
 *     { from: new Date(2023, 11, 24), to: new Date(2023, 11, 26) }, // Christmas
 *   ];
 */
export type Matcher =
  | boolean
  | ((date: Date) => boolean)
  | Date
  | Date[]
  | DateRange
  | DateBefore
  | DateAfter
  | DateInterval
  | DayOfWeek;

/**
 * Match a day falling after the specified date (exclusive).
 *
 * @example
 *   // Match days after February 2, 2019
 *   const matcher: DateAfter = { after: new Date(2019, 1, 2) };
 */
export type DateAfter = { after: Date };

/**
 * Match a day falling before the specified date (exclusive).
 *
 * @example
 *   // Match days before February 2, 2019
 *   const matcher: DateBefore = { before: new Date(2019, 1, 2) };
 */
export type DateBefore = { before: Date };

/**
 * An interval of dates. Unlike {@link DateRange}, the range ends are not
 * included.
 *
 * @example
 *   // Match days between February 2 and February 5, 2019
 *   const matcher: DateInterval = {
 *     after: new Date(2019, 1, 2),
 *     before: new Date(2019, 1, 5),
 *   };
 */
export type DateInterval = { before: Date; after: Date };

/**
 * A range of dates. Unlike {@link DateInterval}, the range ends are included.
 *
 * @example
 *   // Match days between February 2 and February 5, 2019
 *   const matcher: DateRange = {
 *     from: new Date(2019, 1, 2),
 *     to: new Date(2019, 1, 5),
 *   };
 */
export type DateRange = { from: Date | undefined; to?: Date | undefined };

/**
 * Match days of the week (`0-6`, where `0` is Sunday).
 *
 * @example
 *   // Match Sundays
 *   const matcher: DayOfWeek = { dayOfWeek: 0 };
 *   // Match weekends
 *   const matcher: DayOfWeek = { dayOfWeek: [0, 6] };
 */
export type DayOfWeek = { dayOfWeek: number | number[] };

/**
 * The event handler triggered when clicking or interacting with a day.
 *
 * @template EventType - The event type that triggered the event (e.g.
 *   `MouseEvent`, `KeyboardEvent`, etc.).
 * @param date - The date that has triggered the event.
 * @param modifiers - The modifiers belonging to the date.
 * @param e - The DOM event that triggered the event.
 */
export type DayEventHandler<EventType> = (
  date: Date,
  modifiers: Modifiers,
  e: EventType,
) => void;

/**
 * The event handler when a month is changed in the calendar.
 *
 * ```tsx
 * <DayPicker onMonthChange={(month) => console.log(month)} />
 * ```
 *
 * @see https://daypicker.dev/docs/navigation
 */
export type MonthChangeEventHandler = (month: Date) => void;

/**
 * The CSS classnames to use for the {@link UI} elements, the
 * {@link SelectionState} and the {@link DayFlag}.
 *
 * @example
 *   const classNames: ClassNames = {
 *     [UI.Root]: "root",
 *     [UI.Outside]: "outside",
 *     [UI.Nav]: "nav",
 *     // etc.
 *   };
 */
export type ClassNames = {
  [key in UI | SelectionState | DayFlag | Animation]: string;
};

/**
 * The CSS styles to use for the {@link UI} elements, the {@link SelectionState}
 * and the {@link DayFlag}.
 */
export type Styles = {
  [key in UI | SelectionState | DayFlag]: CSSProperties | undefined;
};

/**
 * Represents the modifiers that match a specific day in the calendar.
 *
 * @example
 *   const modifiers: Modifiers = {
 *     today: true, // The day is today
 *     selected: false, // The day is not selected
 *     weekend: true, // Custom modifier for weekends
 *   };
 *
 * @see https://daypicker.dev/guides/custom-modifiers
 */
export type Modifiers = Record<string, boolean>;

/**
 * The style to apply to each day element matching a modifier.
 *
 * @example
 *   const modifiersStyles: ModifiersStyles = {
 *     today: { color: "red" },
 *     selected: { backgroundColor: "blue" },
 *     weekend: { color: "green" },
 *   };
 */
export type ModifiersStyles = Record<string, CSSProperties>;

/**
 * The classnames to assign to each day element matching a modifier.
 *
 * @example
 *   const modifiersClassNames: ModifiersClassNames = {
 *     today: "today", // Use the "today" class for the today's day
 *     selected: "highlight", // Use the "highlight" class for the selected day
 *     weekend: "weekend", // Use the "weekend" class for the weekend days
 *   };
 */
export type ModifiersClassNames = Record<string, string>;

/** The direction to move the focus relative to the current focused date. */
export type MoveFocusDir = "after" | "before";

/** The temporal unit to move the focus by. */
export type MoveFocusBy =
  | "day"
  | "week"
  | "startOfWeek"
  | "endOfWeek"
  | "month"
  | "year";

/**
 * The numbering system supported by DayPicker.
 *
 * - `latn`: Latin (Western Arabic)
 * - `arab`: Arabic-Indic
 * - `arabext`: Eastern Arabic-Indic (Persian)
 * - `deva`: Devanagari
 * - `beng`: Bengali
 * - `guru`: Gurmukhi
 * - `gujr`: Gujarati
 * - `orya`: Oriya
 * - `tamldec`: Tamil
 * - `telu`: Telugu
 * - `knda`: Kannada
 * - `mlym`: Malayalam
 * - `thai`: Thai
 * - `mymr`: Myanmar
 * - `khmr`: Khmer
 * - `laoo`: Lao
 * - `tibt`: Tibetan
 *
 * @see https://daypicker.dev/docs/translation#numeral-systems
 */
export type Numerals =
  | "latn"
  | "arab"
  | "arabext"
  | "deva"
  | "geez"
  | "beng"
  | "guru"
  | "gujr"
  | "orya"
  | "tamldec"
  | "telu"
  | "knda"
  | "mlym"
  | "thai"
  | "mymr"
  | "khmr"
  | "laoo"
  | "tibt";
