// Ported from gpbl/react-day-picker packages/react-day-picker/src/components/*.tsx @ v10.0.2 (MIT, see index.ts)
// Svelte: the props of each default component, which `components` overrides must accept. Every
// part takes Svelte's attribute names (`class`, `tabindex`, `onclick`) and its content as a
// `children` snippet.
import type { Snippet } from "svelte";
import type {
  HTMLAttributes,
  HTMLButtonAttributes,
  HTMLOptionAttributes,
  HTMLSelectAttributes,
  HTMLTableAttributes,
  HTMLThAttributes,
} from "svelte/elements";
import type { CalendarDay, CalendarMonth, CalendarWeek } from "../classes/index.js";
import type { Modifiers } from "../types/shared.js";

type WithChildren<T> = Omit<T, "children"> & { children?: Snippet };

/** Root: the calendar's outer element. `rootRef` is the element, as a bindable prop. */
export type RootProps = WithChildren<HTMLAttributes<HTMLDivElement>> & {
  rootRef?: HTMLDivElement | null;
};
export type CaptionLabelProps = WithChildren<HTMLAttributes<HTMLSpanElement>>;
export type ChevronProps = {
  class?: string;
  style?: string;
  size?: number;
  disabled?: boolean;
  orientation?: "up" | "down" | "left" | "right";
};
export type DayProps = WithChildren<HTMLAttributes<HTMLElement>> & {
  day: CalendarDay;
  modifiers: Modifiers;
};
export type DayButtonProps = WithChildren<HTMLButtonAttributes> & {
  day: CalendarDay;
  modifiers: Modifiers;
};
export type DropdownOption = {
  /** The value of the option. */
  value: number;
  /** The label of the option. */
  label: string;
  /** Whether the dropdown option is disabled (e.g., out of the calendar range). */
  disabled: boolean;
};
export type DropdownProps = Omit<HTMLSelectAttributes, "children"> & {
  options?: DropdownOption[] | undefined;
};
export type DropdownNavProps = WithChildren<HTMLAttributes<HTMLDivElement>>;
export type FooterProps = WithChildren<HTMLAttributes<HTMLDivElement>>;
export type MonthProps = WithChildren<HTMLAttributes<HTMLDivElement>> & {
  calendarMonth: CalendarMonth;
  displayIndex: number;
};
export type MonthCaptionProps = WithChildren<HTMLAttributes<HTMLDivElement>> & {
  calendarMonth: CalendarMonth;
  displayIndex: number;
};
export type MonthGridProps = WithChildren<HTMLTableAttributes>;
export type MonthsProps = WithChildren<HTMLAttributes<HTMLDivElement>>;
export type MonthsDropdownProps = DropdownProps;
export type NavProps = WithChildren<HTMLAttributes<HTMLElement>> & {
  onPreviousClick?: (e: MouseEvent) => void;
  onNextClick?: (e: MouseEvent) => void;
  previousMonth?: Date | undefined;
  nextMonth?: Date | undefined;
};
export type NextMonthButtonProps = WithChildren<HTMLButtonAttributes>;
export type OptionProps = WithChildren<HTMLOptionAttributes>;
export type PreviousMonthButtonProps = WithChildren<HTMLButtonAttributes>;
export type SelectProps = WithChildren<HTMLSelectAttributes>;
export type WeekProps = WithChildren<HTMLAttributes<HTMLTableRowElement>> & {
  week: CalendarWeek;
};
export type WeekNumberProps = WithChildren<HTMLThAttributes> & { week: CalendarWeek };
export type WeekNumberHeaderProps = WithChildren<HTMLThAttributes>;
export type WeekdayProps = WithChildren<HTMLThAttributes>;
export type WeekdaysProps = WithChildren<HTMLAttributes<HTMLTableRowElement>>;
export type WeeksProps = WithChildren<HTMLAttributes<HTMLTableSectionElement>>;
export type YearsDropdownProps = DropdownProps;
