// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/useControlledValue.ts @ v10.0.2 (MIT, see index.ts)
// Svelte: the arguments are getters and the value is read through `value`. The uncontrolled value
// starts at `defaultValue` as it is when the hook is called, as React's useState does.
import { untrack } from "svelte";

/**
 * A value that is controlled when `controlledValue` is defined, and kept in
 * state otherwise.
 *
 * @template T - The type of the value.
 * @param defaultValue The initial value for the uncontrolled state.
 * @param controlledValue The value for the controlled state. If undefined, the
 *   component will use the uncontrolled state.
 * @returns The current value, and a setter for the uncontrolled state.
 */
export function useControlledValue<T>(
  defaultValue: () => T,
  controlledValue: () => T | undefined,
): { readonly value: T; set: (value: T) => void } {
  let uncontrolledValue = $state.raw(untrack(defaultValue));

  return {
    get value() {
      const controlled = controlledValue();
      return controlled === undefined ? uncontrolledValue : controlled;
    },
    set(value: T) {
      uncontrolledValue = value;
    },
  };
}
