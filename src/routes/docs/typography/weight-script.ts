// Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 6c7bfa59 (the weight demo's script)
// The script, one loop shared by both items so they click together: the
// cursor comes down onto the label, rests a beat, clicks it on, holds long
// enough to read the result, clicks it off, and leaves. The item is 36px
// from a 4px inset; the arrow's tip lands just below its middle, over the
// label's first word, and waits above the frame, in the preview's padding.
export const OUT_Y = -28;
export const IN_Y = 24;
/** The item's top and bottom edges, for whether the cursor is over it. */
export const ITEM_TOP = 4;
export const ITEM_BOTTOM = 40;
export const CURSOR_X = 56;
const GLIDE_S = 0.6;
const REST_S = 0.2;
const ON_S = 1.4;
const OFF_S = 0.6;
const AWAY_S = 0.4;
export const LOOP_S = GLIDE_S + REST_S + ON_S + OFF_S + GLIDE_S + AWAY_S;
const at = (s: number) => s / LOOP_S;
const CLICK_ON = at(GLIDE_S + REST_S);
const CLICK_OFF = at(GLIDE_S + REST_S + ON_S);
const LEAVE = at(GLIDE_S + REST_S + ON_S + OFF_S);
export const Y_TIMES = [0, at(GLIDE_S), LEAVE, LEAVE + at(GLIDE_S), 1];
export const Y_KEYS = [OUT_Y, IN_Y, IN_Y, OUT_Y, OUT_Y];
export const selectedAt = (p: number) => p >= CLICK_ON && p < CLICK_OFF;

// Measured: weight alone widens it 2.4px, the paired weights 0.1px.
export const MENU_LABEL = 'Open the settings dialog';

export const wider = (px: number | null) =>
	px === null ? '' : Math.abs(px) < 0.25 ? ': same width' : `: ${Math.abs(px).toFixed(1)}px wider`;
