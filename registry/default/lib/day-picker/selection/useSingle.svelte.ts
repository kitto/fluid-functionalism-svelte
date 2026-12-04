// Ported from gpbl/react-day-picker packages/react-day-picker/src/selection/useSingle.tsx @ v10.0.2 (MIT, see index.ts)
// Svelte: `props` and `dateLib` are getters, read when a day is selected or checked, and
// `selected` is a getter on the returned object.

import type { DateLib } from "../classes/DateLib.js";
import { useControlledValue } from "../helpers/useControlledValue.svelte.js";
import type {
  DayPickerProps,
  Modifiers,
  PropsSingle,
  SelectedValue,
  SelectHandler,
  Selection,
} from "../types/index.js";

export type UseSingle<T extends DayPickerProps> = {
  select: SelectHandler<T>;
  isSelected: (date: Date) => boolean;
  selected: SelectedValue<T>;
};

/**
 * Hook to manage single-date selection in the DayPicker component.
 *
 * @template T - The type of DayPicker props.
 * @param props - The DayPicker props.
 * @param dateLib - The date utility library instance.
 * @returns An object containing the selected date, a function to select a date,
 *   and a function to check if a date is selected.
 */
export function useSingle<T extends DayPickerProps>(
  getProps: () => DayPickerProps,
  getDateLib: () => DateLib,
): Selection<T> {
  const props = () => getProps() as PropsSingle;
  const internal = useControlledValue(
    () => props().selected,
    () => (props().onSelect ? props().selected : undefined),
  );
  const current = () => (!props().onSelect ? internal.value : props().selected);

  const isSelected = (compareDate: Date) => {
    const selected = current();
    return selected ? getDateLib().isSameDay(selected, compareDate) : false;
  };

  const select = (
    triggerDate: Date,
    modifiers: Modifiers,
    e: MouseEvent | KeyboardEvent,
  ) => {
    const { required, onSelect } = props();
    const { isSameDay } = getDateLib();
    const selected = current();
    let newDate: Date | undefined = triggerDate;
    if (!required && selected && selected && isSameDay(triggerDate, selected)) {
      // If the date is the same, clear the selection.
      newDate = undefined;
    }
    if (!onSelect) {
      internal.set(newDate);
    }
    if (required) {
      onSelect?.(newDate as Date, triggerDate, modifiers, e);
    } else {
      onSelect?.(newDate, triggerDate, modifiers, e);
    }
    return newDate;
  };

  return {
    get selected() {
      return current();
    },
    select,
    isSelected,
  } as Selection<T>;
}
