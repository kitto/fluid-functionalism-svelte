// Ported from gpbl/react-day-picker packages/react-day-picker/src/selection/useMulti.tsx @ v10.0.2 (MIT, see index.ts)
// Svelte: `props` and `dateLib` are getters, read when a day is selected or checked, and
// `selected` is a getter on the returned object.

import type { DateLib } from "../classes/DateLib.js";
import { useControlledValue } from "../helpers/useControlledValue.svelte.js";
import type {
  DayPickerProps,
  Modifiers,
  PropsMulti,
  Selection,
} from "../types/index.js";

/**
 * Hook to manage multiple-date selection in the DayPicker component.
 *
 * @template T - The type of DayPicker props.
 * @param props - The DayPicker props.
 * @param dateLib - The date utility library instance.
 * @returns An object containing the selected dates, a function to select dates,
 *   and a function to check if a date is selected.
 */
export function useMulti<T extends DayPickerProps>(
  getProps: () => DayPickerProps,
  getDateLib: () => DateLib,
): Selection<T> {
  const props = () => getProps() as PropsMulti;
  const internal = useControlledValue(
    () => props().selected,
    () => (props().onSelect ? props().selected : undefined),
  );
  const current = () => (!props().onSelect ? internal.value : props().selected);

  const isSelected = (date: Date) => {
    const { isSameDay } = getDateLib();
    return current()?.some((d) => isSameDay(d, date)) ?? false;
  };

  const select = (
    triggerDate: Date,
    modifiers: Modifiers,
    e: MouseEvent | KeyboardEvent,
  ) => {
    const { required, onSelect, min, max } = props();
    const { isSameDay } = getDateLib();
    const selected = current();
    let newDates: Date[] | undefined = [...(selected ?? [])];
    if (isSelected(triggerDate)) {
      if (selected?.length === min) {
        // Min value reached, do nothing
        return;
      }
      if (required && selected?.length === 1) {
        // Required value already selected do nothing
        return;
      }
      newDates = selected?.filter((d) => !isSameDay(d, triggerDate));
    } else {
      if (selected?.length === max) {
        // Max value reached, reset the selection to date
        newDates = [triggerDate];
      } else {
        // Add the date to the selection
        newDates = [...newDates, triggerDate];
      }
    }
    if (!onSelect) {
      internal.set(newDates);
    }
    onSelect?.(newDates, triggerDate, modifiers, e);
    return newDates;
  };

  return {
    get selected() {
      return current();
    },
    select,
    isSelected,
  } as Selection<T>;
}
