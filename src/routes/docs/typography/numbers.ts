// Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ d26eb157 (tabular numbers)
// Measured at 13px: Inter's default "1" is 5.3px wide and its "0" 8.2px, so
// the line drifts 6.2px as the count climbs from 10 to 48. Tabular digits are
// all 8.4px, and the line holds still.
export const COUNT_FROM = 10;
export const COUNT_TO = 48;
export const countLabel = (n: number) => `Installed ${n} of ${COUNT_TO} components`;
export const TICK_MS = 120;
/** Ticks the finished count holds before the next run. */
const HOLD_TICKS = 10;
export const CYCLE_TICKS = COUNT_TO - COUNT_FROM + 1 + HOLD_TICKS;

export const drift = (px: number | null) =>
	px === null ? '' : px < 0.25 ? ': holds still' : `: drifts ${px.toFixed(1)}px`;
