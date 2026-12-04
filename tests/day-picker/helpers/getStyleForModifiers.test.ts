// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getStyleForModifiers.test.ts @ v10.0.2
import { expect, test } from "vitest";
// Svelte: styles are CSS declaration strings (DIVERGENCES.md, "day-picker"), so each style is
// written as one and the result is read back through an element's style declaration.

/** The declarations a style string leaves on an element, later ones winning. */
function declared(style: string) {
  const el = document.createElement("div");
  el.style.cssText = style;
  const out: Record<string, string> = {};
  for (const name of Array.from(el.style)) out[name] = el.style.getPropertyValue(name);
  return out;
}

// Update the path as needed
import type { Modifiers, ModifiersStyles } from "../../../registry/default/lib/day-picker/types/index.js";

import { getStyleForModifiers } from "../../../registry/default/lib/day-picker/helpers/getStyleForModifiers.js";

const defaultModifiers: Modifiers = {
  disabled: false,
  hidden: false,
  outside: false,
  range_end: false,
  range_middle: false,
  range_start: false,
  selected: false,
  focusable: false,
  focused: false,
  today: false,
};

test("applies modifier styles to the base style", () => {
  const dayModifiers: Modifiers = {
    ...defaultModifiers,
    selected: true,
    disabled: false,
  };
  const modifiersStyles: Partial<ModifiersStyles> = {
    selected: "background-color: blue; color: white",
  };
  const expectedStyle = { "background-color": "blue", color: "white" };

  const style = getStyleForModifiers(dayModifiers, {}, modifiersStyles);

  expect(declared(style)).toEqual(expectedStyle);
});

test("ignores modifiers that are not active", () => {
  const dayModifiers: Modifiers = {
    ...defaultModifiers,
    selected: false,
    disabled: true,
  };
  const modifiersStyles: Partial<ModifiersStyles> = {
    disabled: "opacity: 0.5",
  };

  const style = getStyleForModifiers(dayModifiers, {}, modifiersStyles);

  expect(declared(style)).toEqual({ opacity: "0.5" }); // should not have applied the disabled style
});

test("combines multiple active modifier styles", () => {
  const dayModifiers: Modifiers = {
    ...defaultModifiers,
    selected: true,
    highlighted: true,
  };
  const modifiersStyles: Partial<ModifiersStyles> = {
    selected: "background-color: blue",
    highlighted: "border-color: yellow",
  };
  const expectedStyle = { ...declared("background-color: blue"), ...declared("border-color: yellow") };

  const style = getStyleForModifiers(dayModifiers, {}, modifiersStyles);

  expect(declared(style)).toEqual(expectedStyle);
});

test("applies the most recent modifier style when there are conflicts", () => {
  const dayModifiers: Modifiers = {
    ...defaultModifiers,
    selected: true,
    highlighted: true,
  };
  const modifiersStyles: Partial<ModifiersStyles> = {
    selected: "background-color: blue; color: red", // 'color' should be overridden.
    highlighted: "background-color: yellow; color: green",
  };
  const expectedStyle = {
    "background-color": "yellow", // from 'highlighted'
    color: "green", // from 'highlighted', overriding 'selected'
  };

  const style = getStyleForModifiers(dayModifiers, {}, modifiersStyles);

  expect(declared(style)).toEqual(expectedStyle);
});
