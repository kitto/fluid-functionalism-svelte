// Ported from gpbl/react-day-picker packages/react-day-picker/src/useFocus.ts @ v10.0.2 (MIT, see index.ts)
// Svelte: the arguments are getters and the result is a live object.
import { untrack } from "svelte";
import type { CalendarDay, DateLib } from "./classes/index.js";
import { calculateFocusTarget } from "./helpers/calculateFocusTarget.js";
import { getNextFocus } from "./helpers/getNextFocus.js";
import type {
  DayPickerProps,
  Modifiers,
  MoveFocusBy,
  MoveFocusDir,
} from "./types/index.js";
import type { Calendar } from "./useCalendar.svelte.js";

export type UseFocus = {
  /** The date that is currently focused. */
  focused: CalendarDay | undefined;

  /** Check if the given day is the focus target when entering the calendar. */
  isFocusTarget: (day: CalendarDay) => boolean;

  /** Focus the given day. */
  setFocused: (day: CalendarDay | undefined) => void;

  /** Blur the focused day. */
  blur: () => void;

  /** Move the current focus to the next day according to the given direction. */
  moveFocus: (moveBy: MoveFocusBy, moveDir: MoveFocusDir) => void;
};

/**
 * Manages focus behavior for the DayPicker component, including setting,
 * moving, and blurring focus on calendar days.
 *
 * @template T - The type of DayPicker props.
 * @param props - The DayPicker props.
 * @param calendar - The calendar object containing the displayed days and
 *   months.
 * @param getModifiers - A function to retrieve modifiers for a given day.
 * @param isSelected - A function to check if a date is selected.
 * @param dateLib - The date utility library instance.
 * @returns An object containing focus-related methods and the currently
 *   focused day.
 */
export function useFocus<T extends DayPickerProps>(
  props: () => T,
  calendar: Calendar,
  getModifiers: () => (day: CalendarDay) => Modifiers,
  isSelected: () => (date: Date) => boolean,
  dateLib: () => DateLib,
): UseFocus {
  let lastFocused = $state.raw<CalendarDay | undefined>();

  const focusTarget = $derived(
    calculateFocusTarget(
      calendar.days,
      getModifiers(),
      isSelected() || (() => false),
      lastFocused,
    ),
  );
  let focusedDay = $state.raw<CalendarDay | undefined>(
    untrack(() => (props().autoFocus ? focusTarget : undefined)),
  );

  $effect(() => {
    if (!focusedDay || !focusTarget) return;

    const isFocusedDayDisplayed = calendar.days.some((day) =>
      day.isEqualTo(focusedDay!),
    );
    if (!isFocusedDayDisplayed) {
      focusedDay = focusTarget;
    }
  });

  const blur = () => {
    lastFocused = focusedDay;
    focusedDay = undefined;
  };

  const moveFocus = (moveBy: MoveFocusBy, moveDir: MoveFocusDir) => {
    if (!focusedDay) return;
    const nextFocus = getNextFocus(
      moveBy,
      moveDir,
      focusedDay,
      calendar.navStart,
      calendar.navEnd,
      props(),
      dateLib(),
    );
    if (!nextFocus) return;

    if (props().disableNavigation) {
      const isNextInCalendar = calendar.days.some((day) =>
        day.isEqualTo(nextFocus),
      );
      if (!isNextInCalendar) {
        return;
      }
    }

    calendar.goToDay(nextFocus);
    focusedDay = nextFocus;
  };

  const isFocusTarget = (day: CalendarDay) => {
    return Boolean(focusTarget?.isEqualTo(day));
  };

  return {
    isFocusTarget,
    setFocused: (day) => {
      focusedDay = day;
    },
    get focused() {
      return focusedDay;
    },
    blur,
    moveFocus,
  };
}
