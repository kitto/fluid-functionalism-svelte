// Ported from gpbl/react-day-picker packages/react-day-picker/src/selection/useRange.tsx @ v10.0.2 (MIT, see index.ts)
// Svelte: `props` and `dateLib` are getters, read when a day is selected or checked, and
// `selected` is a getter on the returned object.

import type { DateLib } from "../classes/DateLib.js";
import { useControlledValue } from "../helpers/useControlledValue.svelte.js";
import type {
  DayPickerProps,
  Modifiers,
  PropsRange,
  Selection,
} from "../types/index.js";
import { addToRange, rangeContainsModifiers } from "../utils/index.js";
import { rangeIncludesDate } from "../utils/rangeIncludesDate.js";

/**
 * Hook to manage range selection in the DayPicker component.
 *
 * @template T - The type of DayPicker props.
 * @param props - The DayPicker props.
 * @param dateLib - The date utility library instance.
 * @returns An object containing the selected range, a function to select a
 *   range, and a function to check if a date is within the range.
 */
export function useRange<T extends DayPickerProps>(
  getProps: () => DayPickerProps,
  getDateLib: () => DateLib,
): Selection<T> {
  const props = () => getProps() as PropsRange;
  const internal = useControlledValue(
    () => props().selected,
    () => (props().onSelect ? props().selected : undefined),
  );
  const current = () => (!props().onSelect ? internal.value : props().selected);

  const isSelected = (date: Date) => {
    const selected = current();
    return selected && rangeIncludesDate(selected, date, false, getDateLib());
  };

  const select = (
    triggerDate: Date,
    modifiers: Modifiers,
    e: MouseEvent | KeyboardEvent,
  ) => {
    const {
      disabled,
      excludeDisabled,
      resetOnSelect,
      required,
      onSelect,
      min,
      max,
    } = props();
    const dateLib = getDateLib();
    const selected = current();
    let newRange: ReturnType<typeof addToRange>;
    if (triggerDate) {
      const selectedFrom = selected?.from;
      const selectedTo = selected?.to;
      const hasFullRange = !!selectedFrom && !!selectedTo;
      const isClickingSingleDayRange =
        !!selectedFrom &&
        !!selectedTo &&
        dateLib.isSameDay(selectedFrom, selectedTo) &&
        dateLib.isSameDay(triggerDate, selectedFrom);

      if (resetOnSelect && (hasFullRange || !selected?.from)) {
        if (!required && isClickingSingleDayRange) {
          newRange = undefined;
        } else {
          newRange = { from: triggerDate, to: undefined };
        }
      } else {
        newRange = addToRange(
          triggerDate,
          selected,
          min,
          max,
          required,
          dateLib,
        );
      }
    }

    if (excludeDisabled && disabled && newRange?.from && newRange.to) {
      if (
        rangeContainsModifiers(
          { from: newRange.from, to: newRange.to },
          disabled,
          dateLib,
        )
      ) {
        // if a disabled days is found, the range is reset
        newRange.from = triggerDate;
        newRange.to = undefined;
      }
    }

    if (!onSelect) {
      internal.set(newRange);
    }
    onSelect?.(newRange, triggerDate, modifiers, e);

    return newRange;
  };

  return {
    get selected() {
      return current();
    },
    select,
    isSelected,
  } as Selection<T>;
}
