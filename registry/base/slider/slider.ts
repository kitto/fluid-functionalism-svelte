// Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ d26eb157
// Svelte: one component per file in this folder; this file keeps the types, the constants and
// the pure helpers.
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// One Slider, two engines picked by the size ladder. The default step renders
// ComfortableSlider: a 32px bordered row holding the label and value, drawn as
// pips (one dot per step) or a scrubber. The compact step renders
// CompactSlider: a thumb on a pill track with ranges, step dots, a value list
// and a click-to-edit value. Both position every moving layer with motion
// values over an invisible slider primitive that supplies ARIA and arrow keys.
// Pointer input never reaches the primitive, so presses can spring, not jump.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SliderValue = number | [number, number];
export type ValuePosition = 'left' | 'right' | 'top' | 'bottom' | 'tooltip';

/** Props of the compact engine — the feature-rich design (ranges, discrete
 *  step lists, value display) that renders the ladder's compact step. The
 *  public <Slider> accepts these plus `variant` and `size`. */
export interface SliderEngineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
	/** Svelte: bindable (`bind:value`). */
	value: SliderValue;
	/** Svelte: optional; `bind:value` alone also works. */
	onChange?: (value: SliderValue) => void;
	min?: number;
	max?: number;
	step?: number;
	/**
	 * Discrete list of allowed values, e.g. [0.1, 0.5, 0.7, 1.1, 1.3].
	 *
	 * When set, the thumb snaps only to these values (positioned proportionally
	 * along the track) and arrow keys walk the list. `min`/`max` derive from the
	 * list's extremes and `step` is ignored.
	 */
	steps?: number[];
	showSteps?: boolean;
	showValue?: boolean;
	/** "tooltip" shows a bubble above each thumb only while hovered or
	 *  pressed; the other positions place a click-to-edit label on that side
	 *  of the track. */
	valuePosition?: ValuePosition;
	/** Formats every displayed value (labels and tooltips) and, with `steps`,
	 *  the thumbs' aria-valuetext. */
	formatValue?: (v: number) => string;
	/** The thumb's accessible name, also shown as text (the value label's
	 *  prefix, or the row's leading label at the default size). Range thumbs
	 *  get "<label> minimum" / "<label> maximum". */
	label?: string;
	disabled?: boolean;
	trackClassName?: string;
	/** Svelte: a CSS declaration string, for CSSProperties. */
	trackStyle?: string;
	fillClassName?: string;
	/** Svelte: a CSS declaration string, for CSSProperties. */
	fillStyle?: string;
	hideFill?: boolean;
	thumbColor?: string;
	thumbBorderColor?: string;
	ref?: HTMLDivElement | null;
}

export interface SliderComfortableProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'defaultValue' | 'ondrag' | 'ondragstart' | 'ondragend' | 'ondragover' | 'onanimationstart'
> {
	/** Svelte: bindable (`bind:value`). */
	value: number;
	/** Svelte: optional; `bind:value` alone also works. */
	onChange?: (value: number) => void;
	min?: number;
	max?: number;
	step?: number;
	variant?: 'pips' | 'scrubber';
	label?: string;
	formatValue?: (v: number) => string;
	disabled?: boolean;
	ref?: HTMLDivElement | null;
}

export interface SliderProps extends SliderEngineProps {
	/** Default-step layout: value pips along the track, or an edge-to-edge
	 *  scrubber. Ignored when the compact design renders. */
	variant?: 'pips' | 'scrubber';
	/** Pins the slider to one step of the size ladder.
	 *  Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

// The thumb's layout box. Travel is the track width minus this, so the thumb
// never overhangs either end; the visible knob is THUMB_SIZE_REST inside it.
export const THUMB_SIZE = 20;
export const THUMB_SIZE_REST = 16;
// 2px shorter than the thumb box, so the 16px knob fits inside the pill with
// 1px to spare above and below.
export const TRACK_BG_HEIGHT = 18;
// Step dots grow 1.25x (4px → 5px) while the slider is hovered.
export const DOT_SIZE = 4;
export const PIP_SIZE = 5;
// Inset track BG so its rounded-end centers align with thumb centers at min/max
export const TRACK_INSET = (THUMB_SIZE - TRACK_BG_HEIGHT) / 2;

// Steps closer than this on average, in px, keep the bubble that follows the
// pointer: a glide between them would trail a moving pointer and mount a
// tooltip per px.
export const STEP_GLIDE_MIN_GAP = 16;

/** A step under the pointer, for StepHoverValue. */
export interface HoverStep {
	value: number;
	/** The step's center, in the px of the element the bubble is placed in. */
	x: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Value → the thumb's left offset in layout px. Thumb centers land
// THUMB_SIZE / 2 in from each end, the same inset the pill's end caps, step
// dots and hover bar measure from.
export function valueToPixel(v: number, min: number, max: number, trackWidth: number): number {
	if (max === min) return 0;
	const usable = trackWidth - THUMB_SIZE;
	return ((v - min) / (max - min)) * usable;
}

// Strict `<`: a value exactly halfway between two entries snaps to the lower.
export function nearestStepIndex(v: number, steps: number[]): number {
	let idx = 0;
	for (let i = 1; i < steps.length; i++) {
		if (Math.abs(steps[i] - v) < Math.abs(steps[idx] - v)) idx = i;
	}
	return idx;
}

// Inverse of valueToPixel with snapping built in: the nearest `steps` entry,
// or the step grid clamped to min/max. Press, drag and release all go
// pixel → snapped value → pixel through here, so a thumb at rest always sits
// on a value the slider can emit.
export function pixelToValue(
	px: number,
	min: number,
	max: number,
	step: number,
	trackWidth: number,
	stepValues: number[] | null = null,
): number {
	const usable = trackWidth - THUMB_SIZE;
	if (usable <= 0) return min;
	const raw = (px / usable) * (max - min) + min;
	if (stepValues) return stepValues[nearestStepIndex(raw, stepValues)];
	const snapped = Math.round((raw - min) / step) * step + min;
	return Math.max(min, Math.min(max, snapped));
}

// The primitive and the per-thumb math both take arrays; a single value
// becomes a one-entry array.
export function toRadixValue(value: SliderValue): number[] {
	return Array.isArray(value) ? value : [value];
}

/** Props only the compact engine implements; setting any one routes the
 *  slider to it (see needsCompactEngine in slider.svelte). */
export const COMPACT_ENGINE_PROPS = [
	'steps',
	'showSteps',
	'showValue',
	'valuePosition',
	'trackClassName',
	'trackStyle',
	'fillClassName',
	'fillStyle',
	'hideFill',
	'thumbColor',
	'thumbBorderColor',
] as const;
