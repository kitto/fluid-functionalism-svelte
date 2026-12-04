// Ported from gpbl/react-day-picker examples/Single.test.tsx @ v10.0.2
import { render } from "@testing-library/svelte";
import { beforeEach, describe, expect, test } from "vitest";
import Single from "../fixtures/day-picker/Single.svelte";
import { dateButton, gridcell, setTestTime, user } from "./test-utils.js";

const today = new Date(2021, 10, 25);

setTestTime(today);
beforeEach(() => {
  render(Single);
});

describe("when a day is clicked", () => {
  const day = new Date(2021, 10, 1);
  beforeEach(async () => {
    await user.click(dateButton(day));
  });
  test("should appear as selected", () => {
    expect(gridcell(day, true)).toHaveAttribute("aria-selected", "true");
    expect(dateButton(day)).toHaveFocus();
    expect(gridcell(day, true)).toHaveClass("rdp-selected");
  });
  describe("when the day is clicked again", () => {
    beforeEach(async () => {
      await user.click(dateButton(day));
    });
    test("should not appear as selected", () => {
      expect(gridcell(day, true)).not.toHaveAttribute("aria-selected");
    });
  });
});
