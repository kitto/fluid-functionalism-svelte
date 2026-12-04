// Ported from gpbl/react-day-picker packages/react-day-picker/src/useCalendar.ts @ v10.0.2 (MIT, see index.ts)
// Svelte: the arguments are getters and the result is a live object. The months are a `$derived`
// over the props upstream's useMemo lists, and the first month is uncontrolled state unless
// `month` is set.
import { untrack } from "svelte";
import type {
  CalendarDay,
  CalendarMonth,
  CalendarWeek,
  DateLib,
} from "./classes/index.js";
import { getDates } from "./helpers/getDates.js";
import { getDays } from "./helpers/getDays.js";
import { getDisplayMonths } from "./helpers/getDisplayMonths.js";
import { getInitialMonth } from "./helpers/getInitialMonth.js";
import { getMonths } from "./helpers/getMonths.js";
import { getNavMonths } from "./helpers/getNavMonth.js";
import { getNextMonth } from "./helpers/getNextMonth.js";
import { getPreviousMonth } from "./helpers/getPreviousMonth.js";
import { getWeeks } from "./helpers/getWeeks.js";
import { useControlledValue } from "./helpers/useControlledValue.svelte.js";
import type { DayPickerProps } from "./types/props.js";

/**
 * Represents the calendar object returned by the `useCalendar` hook.
 *
 * This object provides access to the calendar's days, weeks, and months, as
 * well as navigation and state management functions.
 */
export interface Calendar {
  /** All the days displayed in the calendar. */
  days: CalendarDay[];
  /** The weeks displayed in the calendar. */
  weeks: CalendarWeek[];
  /** The months displayed in the calendar. */
  months: CalendarMonth[];

  /** The next month to display. */
  nextMonth: Date | undefined;
  /** The previous month to display. */
  previousMonth: Date | undefined;

  /**
   * The month where the navigation starts. `undefined` if the calendar can be
   * navigated indefinitely to the past.
   */
  navStart: Date | undefined;
  /**
   * The month where the navigation ends. `undefined` if the calendar can be
   * navigated indefinitely to the past.
   */
  navEnd: Date | undefined;

  /** Navigate to the specified month. Will fire the `onMonthChange` callback. */
  goToMonth: (month: Date) => void;
  /**
   * Navigate to the specified date. If the second parameter (refDate) is
   * provided and the date is before the refDate, then the month is set to one
   * month before the date.
   *
   * @param day - The date to navigate to.
   * @param dateAfter - Optional. If `date` is before `dateAfter`, the month is
   *   set to one month before the date.
   */
  goToDay: (day: CalendarDay) => void;
}

/**
 * Provides the calendar object to work with the calendar in custom components.
 *
 * @private
 * @param props - The DayPicker props related to calendar configuration.
 * @param dateLib - The date utility library instance.
 * @returns The calendar object containing displayed days, weeks, months, and
 *   navigation methods.
 */
export function useCalendar(
  props: () => Pick<
    DayPickerProps,
    | "captionLayout"
    | "endMonth"
    | "startMonth"
    | "today"
    | "fixedWeeks"
    | "ISOWeek"
    | "numberOfMonths"
    | "pagedNavigation"
    | "reverseMonths"
    | "disableNavigation"
    | "onMonthChange"
    | "month"
    | "defaultMonth"
    | "timeZone"
    | "broadcastCalendar"
  >,
  dateLib: () => DateLib,
): Calendar {
  const nav = $derived(getNavMonths(props(), dateLib()));
  const navStart = $derived(nav[0]);
  const navEnd = $derived(nav[1]);

  const initialMonth = $derived(
    getInitialMonth(props(), navStart, navEnd, dateLib()),
  );
  const firstMonth = useControlledValue(
    () => initialMonth,
    // initialMonth is always computed from props.month if provided
    () => (props().month ? initialMonth : undefined),
  );

  // Change the initial month when the time zone changes.
  let lastTimeZone = untrack(() => props().timeZone);
  $effect.pre(() => {
    const timeZone = props().timeZone;
    if (timeZone === lastTimeZone) return;
    lastTimeZone = timeZone;
    untrack(() => firstMonth.set(initialMonth));
  });

  // Recomputed only when the props upstream's useMemo lists change: the
  // month is compared by its time, as upstream's dependency list does.
  const firstMonthTime = $derived(firstMonth.value.getTime());
  const memo = $derived.by(() => {
    void firstMonthTime;
    const p = props();
    const lib = dateLib();
    const first = untrack(() => firstMonth.value);
    const displayMonths = getDisplayMonths(
      first,
      navEnd,
      { numberOfMonths: p.numberOfMonths },
      lib,
    );

    const dates = getDates(
      displayMonths,
      p.endMonth ? lib.endOfMonth(p.endMonth) : undefined,
      {
        ISOWeek: p.ISOWeek,
        fixedWeeks: p.fixedWeeks,
        broadcastCalendar: p.broadcastCalendar,
      },
      lib,
    );

    const months = getMonths(
      displayMonths,
      dates,
      {
        broadcastCalendar: p.broadcastCalendar,
        fixedWeeks: p.fixedWeeks,
        ISOWeek: p.ISOWeek,
        reverseMonths: p.reverseMonths,
      },
      lib,
    );

    const weeks = getWeeks(months);
    const days = getDays(months);

    const previousMonth = getPreviousMonth(first, navStart, p, lib);
    const nextMonth = getNextMonth(first, navEnd, p, lib);

    return {
      months,
      weeks,
      days,
      previousMonth,
      nextMonth,
    };
  });

  const isDayInCalendar = (day: CalendarDay) =>
    memo.weeks.some((week: CalendarWeek) =>
      week.days.some((d) => d.isEqualTo(day)),
    );

  const goToMonth = (date: Date) => {
    const { disableNavigation, onMonthChange } = props();
    const { startOfMonth } = dateLib();
    if (disableNavigation) {
      return;
    }
    let newMonth = startOfMonth(date);
    // if month is before start, use the first month instead
    if (navStart && newMonth < startOfMonth(navStart)) {
      newMonth = startOfMonth(navStart);
    }
    // if month is after endMonth, use the last month instead
    if (navEnd && newMonth > startOfMonth(navEnd)) {
      newMonth = startOfMonth(navEnd);
    }
    firstMonth.set(newMonth);
    onMonthChange?.(newMonth);
  };

  const goToDay = (day: CalendarDay) => {
    // is this check necessary?
    if (isDayInCalendar(day)) {
      return;
    }
    goToMonth(day.date);
  };

  return {
    get months() {
      return memo.months;
    },
    get weeks() {
      return memo.weeks;
    },
    get days() {
      return memo.days;
    },

    get navStart() {
      return navStart;
    },
    get navEnd() {
      return navEnd;
    },

    get previousMonth() {
      return memo.previousMonth;
    },
    get nextMonth() {
      return memo.nextMonth;
    },

    goToMonth,
    goToDay,
  };
}
