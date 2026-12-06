// Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 033f95e7 (helpers and data)
// Svelte: the page's plain helpers and data, shared by its demo components.
import { shapeMap, type ShapeVariant } from '#lib/shape-context/index.js';
import { ACCENT_VAR } from '#lib/accent.js';

export const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

// Demo surfaces follow the Radius setting, and nested ones stay concentric:
// outer = inner + inset + border (skill rule; sharp stays 1px at every level).
// Layers 24px or more apart (dialog padding, the level stack) are tuned
// independently, like the real Dialog. Rounded keeps the original radii there.
export function demoRadius(variant: ShapeVariant) {
	const sharp = variant === 'sharp';
	return {
		panel: { rounded: 'rounded-2xl', pill: 'rounded-3xl', sharp: 'rounded-[1px]' }[variant],
		field: { rounded: 'rounded-xl', pill: 'rounded-[20px]', sharp: 'rounded-[1px]' }[variant],
		menu: sharp ? 'rounded-[1px]' : 'rounded-xl',
		button: { rounded: 'rounded-lg', pill: 'rounded-full', sharp: 'rounded-[1px]' }[variant],
		// Swatch chips (shape.container) sit 16px inside their panel.
		swatchPanel: { borderRadius: sharp ? 1 : shapeMap[variant].containerRadius + 16 },
		// A menu (popups cap at rounded) sits 16px plus a 1px border inside its panel.
		menuPanel: { borderRadius: sharp ? 1 : shapeMap.rounded.containerRadius + 16 + 1 },
	};
}

// The page annotations draw in the accent (right panel > Accent).
export const ANNOTATION_ACCENT = ACCENT_VAR;
// Red marks the collapse: the dialog and the dropdown share one surface, so
// their callouts go red to flag the problem. The page background stays blue
// (it's just orienting context, not part of the bug).
const ANNOTATION_RED = '#FF6B6B';

// Each callout: a label chip plus a curved arrow drawn in the shared
// 600×600 overlay (1 unit = 1px). Coordinates are tuned against the fixed
// canvas below so the arrowheads land on the three surfaces.
export type ArrowKey = 'page' | 'dialog' | 'dropdown';

export const ANNOTATIONS: {
	key: ArrowKey;
	title: string;
	hex: string;
	swatch: string;
	color: string;
	label: { left: number; top: number; align: 'left' | 'right' };
	// Base anchor points (in the 600×600 canvas). The control point — and thus
	// the curvature — is derived at render time from the DialKit `curve` value.
	start: { x: number; y: number };
	end: { x: number; y: number };
}[] = [
	{
		key: 'page',
		title: 'Page background',
		hex: '#171717',
		swatch: '#171717',
		color: ANNOTATION_ACCENT,
		label: { left: 14, top: 24, align: 'left' },
		start: { x: 118, y: 74 },
		end: { x: 84, y: 150 },
	},
	{
		key: 'dialog',
		title: 'Dialog',
		hex: '#333333',
		swatch: '#333333',
		color: ANNOTATION_RED,
		label: { left: 8, top: 300, align: 'left' },
		start: { x: 118, y: 300 },
		end: { x: 152, y: 214 },
	},
	{
		key: 'dropdown',
		title: 'Role dropdown',
		hex: '#333333',
		swatch: '#333333',
		color: ANNOTATION_RED,
		label: { left: 442, top: 300, align: 'left' },
		start: { x: 500, y: 338 },
		end: { x: 434, y: 306 },
	},
];

// Hand-tuned arrow transforms per annotation. x/y translate the arrow,
// rotation pivots it around its midpoint, curve sets the bow, and labelX/labelY
// nudge the label.
export type ArrowDial = {
	x: number;
	y: number;
	rotation: number;
	curve: number;
	labelX: number;
	labelY: number;
};
export const ARROW_VALUES: Record<ArrowKey, ArrowDial> = {
	page: { x: -50, y: 0, rotation: -60, curve: 23, labelX: 0, labelY: 10 },
	dialog: { x: -20, y: -10, rotation: 20, curve: -18, labelX: 30, labelY: 0 },
	dropdown: { x: -20, y: -20, rotation: -40, curve: 18, labelX: 60, labelY: 0 },
};

// Compose a quadratic-Bézier path from base anchors + live dial values.
// rotation pivots the chord around its midpoint, x/y translate the whole arrow,
// and curve sets the perpendicular bow of the control point.
export function buildArrowPath(
	start: { x: number; y: number },
	end: { x: number; y: number },
	dial: { x: number; y: number; rotation: number; curve: number },
) {
	const mx = (start.x + end.x) / 2;
	const my = (start.y + end.y) / 2;
	const a = (dial.rotation * Math.PI) / 180;
	const cos = Math.cos(a);
	const sin = Math.sin(a);
	const place = (px: number, py: number) => ({
		x: mx + (px - mx) * cos - (py - my) * sin + dial.x,
		y: my + (px - mx) * sin + (py - my) * cos + dial.y,
	});
	const s = place(start.x, start.y);
	const e = place(end.x, end.y);
	const dx = e.x - s.x;
	const dy = e.y - s.y;
	const len = Math.hypot(dx, dy) || 1;
	const nx = -dy / len;
	const ny = dx / len;
	const cx = (s.x + e.x) / 2 + nx * dial.curve;
	const cy = (s.y + e.y) / 2 + ny * dial.curve;
	const f = (n: number) => Math.round(n * 10) / 10;
	return `M${f(s.x)},${f(s.y)} Q${f(cx)},${f(cy)} ${f(e.x)},${f(e.y)}`;
}

// Dark-mode surface hex map — used to label the demo with raw color values.
// Kept in sync with the --surface-N tokens in src/app.css.
export const SURFACE_HEX_DARK: Record<number, string> = {
	1: '#171717',
	2: '#1E1E1E',
	3: '#252525',
	4: '#2C2C2C',
	5: '#333333',
	6: '#3A3A3A',
	7: '#414141',
	8: '#484848',
};

// "rgb(r, g, b)" → "#RRGGBB"
export function rgbToHex(rgb: string) {
	const m = rgb.match(/\d+/g);
	if (!m || m.length < 3) return rgb;
	return (
		'#' +
		m
			.slice(0, 3)
			.map((n) => Number(n).toString(16).padStart(2, '0'))
			.join('')
			.toUpperCase()
	);
}

// Hand-tuned transforms for the two solution callouts.
export const SOLUTION_VALUES: Record<'dialog' | 'dropdown', ArrowDial> = {
	dialog: { x: 0, y: -60, rotation: 20, curve: -10, labelX: 0, labelY: -30 },
	dropdown: { x: 0, y: 0, rotation: 0, curve: 10, labelX: 10, labelY: 10 },
};

/** The rows of the invite dialog's role picker. */
export const ROLES = [
	{
		icon: 'users',
		label: 'Workspace owner',
		description: 'Can change workspace settings and invite new members',
	},
	{
		icon: 'user',
		label: 'Member',
		description: "Can't change workspace settings or invite new members",
	},
	{
		icon: 'lock',
		label: 'Restricted member',
		description: 'Can only see and edit content they created',
	},
] as const;
