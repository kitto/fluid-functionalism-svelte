// Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (the shared values and hooks)
// Svelte: the tiles are one component each beside this file (`*-tile.svelte`); this file keeps
// the contexts, constants and hooks they share. Contexts hold getters, so a reader follows them.

// ---------------------------------------------------------------------------
// The Icons page's sections: the Fluid icons at work in real components,
// tile by tile. One source for two pages: /docs/icons draws them with the
// free icons (icons-fluid plus icons-fluid-docs), and
// icons.fluidfunctionalism.com imports this file and draws them with the
// full set, adding its own sections in the slots IconsSections leaves.
//
// Tiles draw whatever the surrounding IconProvider holds and follow the
// Radius setting: the tiles' corners, the keyline guides and, through the
// icons themselves, the icons' corners.
// ---------------------------------------------------------------------------

import { getContext, setContext } from 'svelte';
import { spring } from '#lib/springs.js';
import { useIcons, type IconComponent } from '#lib/icon-context/index.js';
import { useShape, type ShapeVariant } from '#lib/shape-context/index.js';
import { useCardArt } from '../card-art.svelte.js';

/** The keyshape guides' corner radius in each Radius: a frame's radius (3)
 *  scaled like the icons' corners (0, 1, 1.5), so a framed icon sits exactly
 *  on its guide. */
export const GUIDE_RADIUS: Record<ShapeVariant, number> = { sharp: 0, rounded: 3, pill: 4.5 };

/** The stroke a page draws its icons at, when it scales them (1.5 by
 *  default): the weights tile undoes it to show each stroke as is. */
const PAGE_STROKE = Symbol('PageStrokeContext');
export interface PageStroke {
	readonly stroke: number;
}
const REST_STROKE: PageStroke = { stroke: 1.5 };
export function setPageStroke(value: PageStroke) {
	setContext(PAGE_STROKE, value);
}
export const usePageStroke = (): PageStroke =>
	getContext<PageStroke | undefined>(PAGE_STROKE) ?? REST_STROKE;
/** Sets the page's stroke, when the page lets the tiles set it. */
const SET_PAGE_STROKE = Symbol('SetPageStrokeContext');
export function setSetPageStroke(value: () => ((stroke: number) => void) | null) {
	setContext(SET_PAGE_STROKE, value);
}
export const useSetPageStroke = () =>
	getContext<(() => ((stroke: number) => void) | null) | undefined>(SET_PAGE_STROKE)?.() ?? null;
/** The stroke and its text weights, held back for the weights section alone
 *  (StrokeWeight's `scope="section"`); WeightScope applies them there. */
const SCOPED_STROKE = Symbol('ScopedStrokeContext');
export interface ScopedStroke {
	readonly stroke: number;
	readonly vars: StrokeVars;
}
export function setScopedStroke(value: ScopedStroke | null) {
	setContext(SCOPED_STROKE, value);
}
export const useScopedStroke = () =>
	getContext<ScopedStroke | null | undefined>(SCOPED_STROKE) ?? null;

/** An icon drawn at the page's stroke: whatever strokeWidth a component asks
 *  for, scaled by the page's stroke over the 1.5 rest stroke. Stable, so a
 *  stroke change redraws icons without remounting them. */
// Svelte: an adapter like the icon sets' (a component function that calls the icon with
// getters), reading the page's stroke as it starts.
export function withPageStroke(Icon: IconComponent): IconComponent {
	return function PageStrokeIcon(internals, props) {
		const page = usePageStroke();
		return Icon(internals, {
			get size() {
				return props.size;
			},
			get strokeWidth() {
				return ((props.strokeWidth ?? 1.5) * page.stroke) / 1.5;
			},
			get class() {
				return props.class;
			},
			get 'aria-hidden'() {
				return props['aria-hidden'];
			},
		});
	};
}

// The text's three weights (fontWeights: 400, 550, 700), set inline on each
// element, re-pointed at variables so they follow the icons' stroke. Both
// quote styles: server HTML keeps 'wght', the browser rewrites an inline
// style it updates to "wght". The weight's own transition sits in the base
// layer, under Tailwind's utilities, so any element with a transition class
// of its own keeps it. `.weight-fixed` opts an element out.
export const STROKE_WEIGHT_CSS = `
.stroke-weight { font-variation-settings: 'wght' var(--w-normal), 'opsz' 14; }
@layer base { :where(.stroke-weight, .stroke-weight *) { transition: font-variation-settings 180ms ease-out; } }
:is(.stroke-weight [style*="'wght' 400"], .stroke-weight [style*='"wght" 400']):not(.weight-fixed) { font-variation-settings: 'wght' var(--w-normal), 'opsz' 14 !important; }
:is(.stroke-weight [style*="'wght' 550"], .stroke-weight [style*='"wght" 550']):not(.weight-fixed) { font-variation-settings: 'wght' var(--w-semibold), 'opsz' 18 !important; }
:is(.stroke-weight [style*="'wght' 700"], .stroke-weight [style*='"wght" 700']):not(.weight-fixed) { font-variation-settings: 'wght' var(--w-bold), 'opsz' 25 !important; }
`;

/** A text weight at `stroke`. Body text (`base` 400, `share` 1) takes the
 *  weight that matches the stroke by eye: a quarter of stroke per 50 of
 *  weight, 250 at 1 to 450 at 2, so 1.5 pairs with 350 and 1.75 with the
 *  site's own 400. It runs just above the stem of Inter's capital I, which
 *  is as thick as these strokes at 217 / 271 / 324 / 378 / 438. Heavier
 *  tokens move by a `share` of the same step, since their stems grow more
 *  slowly per unit of weight. */
export function strokeWeight(stroke: number, base: number, share: number) {
	return base + (stroke - 1.75) * 200 * share;
}

/** Svelte: StrokeWeight's `vars`, as the three custom properties' values. */
export interface StrokeVars {
	normal: number;
	semibold: number;
	bold: number;
}
export function strokeVars(stroke: number): StrokeVars {
	return {
		normal: strokeWeight(stroke, 400, 1),
		semibold: strokeWeight(stroke, 550, 0.75),
		bold: strokeWeight(stroke, 700, 0.5),
	};
}

// Tile corners follow the site's Radius setting (the right panel, or R), and
// so do the frames drawn inside them. Rounded keeps the tiles' own 16px.
const TILE_RADIUS: Record<ShapeVariant, number> = { pill: 32, rounded: 16, sharp: 1 };
const WINDOW_RADIUS: Record<ShapeVariant, number> = { pill: 28, rounded: 22, sharp: 1 };
const BUBBLE_RADIUS: Record<ShapeVariant, number> = { pill: 20, rounded: 16, sharp: 1 };

// Svelte: each value is the radius in px, for `style:border-radius`.
export function useTileRadius() {
	const shape = useShape();
	return {
		get tile() {
			return `${TILE_RADIUS[shape.variant]}px`;
		},
		get window() {
			return `${WINDOW_RADIUS[shape.variant]}px`;
		},
		get bubble() {
			return `${BUBBLE_RADIUS[shape.variant]}px`;
		},
		// Panels inside a tile use the components' container radius, as the real
		// InputMessage and Dropdown do.
		get panel() {
			return `${shape.containerRadius}px`;
		},
	};
}

// Film grain laid over the backdrops, so the flat mesh reads as a photo.
export const GRAIN =
	"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

// The card banner's accent mesh (see useCardArt), stretched to the tile so
// all four blobs stay in frame and follow the visitor's accent.
// Safari keeps an SVG background at its own 16:9 whatever background-size
// says, leaving a band of color in a taller tile: the SVG has to say itself
// that it may be stretched.
const STRETCHED = (svg: string) =>
	svg.replace("width='320' height='180'%3E", "viewBox='0 0 320 180' preserveAspectRatio='none'%3E");

/** Svelte: a getter, so the art follows the accent. */
export function useAccentArt() {
	const art = useCardArt();
	return () => `url("${STRETCHED(art.banner)}") center / 100% 100% no-repeat`;
}

// The accent mesh's four soft blobs, in greys, for tiles that shouldn't take
// the accent. Much darker in dark mode, through the page's light-dark().
export const NEUTRAL_ART = [
	'radial-gradient(70% 70% at 12% 16%, light-dark(#8f8f8f, #3a3a3a) 0%, transparent 100%)',
	'radial-gradient(65% 65% at 90% 12%, light-dark(#c4c4c4, #2c2c2c) 0%, transparent 100%)',
	'radial-gradient(75% 75% at 82% 94%, light-dark(#7d7d7d, #343434) 0%, transparent 100%)',
	'radial-gradient(68% 68% at 24% 90%, light-dark(#a8a8a8, #2f2f2f) 0%, transparent 100%)',
	'light-dark(#e4e4e4, #1f1f1f)',
].join(', ');

// The page's provider holds more names than the registry's IconName lists.
export const useAllIcons = () => useIcons() as unknown as Record<string, IconComponent>;

// ── One glyph over the keyshapes ─────────────────────────────

// The 24 pixel grid behind every icon: one cell per unit, the canvas frame
// and its diagonals, and the keyshapes.
export const PIXEL_LINES = Array.from(
	{ length: 23 },
	(_, n) => `M${n + 1} 0v24M0 ${n + 1}h24`,
).join('');

/** The diamond keyshape, drawn like the set's own diamond: its points on the
 *  2-unit padding, 20 across like the circle. Sharp has square points; with
 *  rounded corners the edges move out to 11 from the centre and the corner
 *  radius is 0.8 of the frames' (`guide`: 2.4 for Rounded, 3.6 for Pill), so
 *  the rounded points still land on, or just inside, the padding. */
export function diamondKeyshape(guide: number) {
	if (guide <= 0) return 'M12 2L22 12L12 22L2 12Z';
	const e = 11;
	const r = guide * 0.8;
	const t = +(r / Math.SQRT2).toFixed(3);
	const f = (n: number) => +n.toFixed(3);
	const arc = `A${f(r)} ${f(r)} 0 0 1`;
	return [
		`M${f(12 + t)} ${f(12 - e + t)}`,
		`L${f(12 + e - t)} ${f(12 - t)}`,
		`${arc} ${f(12 + e - t)} ${f(12 + t)}`,
		`L${f(12 + t)} ${f(12 + e - t)}`,
		`${arc} ${f(12 - t)} ${f(12 + e - t)}`,
		`L${f(12 - e + t)} ${f(12 + t)}`,
		`${arc} ${f(12 - e + t)} ${f(12 - t)}`,
		`L${f(12 - t)} ${f(12 - e + t)}`,
		`${arc} ${f(12 + t)} ${f(12 - e + t)}Z`,
	].join('');
}

/** How the sections read: "display", the icon site's headlines and large
 *  buttons, or "docs", the docs site's page-title headings and smaller
 *  buttons. */
const SECTIONS_STYLE = Symbol('SectionsStyleContext');
export function setSectionsStyle(value: () => 'display' | 'docs') {
	setContext(SECTIONS_STYLE, value);
}
export const useSectionsStyle = () =>
	getContext<(() => 'display' | 'docs') | undefined>(SECTIONS_STYLE)?.() ?? 'display';

// ── The skill ────────────────────────────────────────────────

// The skill is always named the way you type it, so the page teaches the
// command along with the name.
export const SKILL = '/fluid-functionalism-icons';

/** Where the film is served: the icon site. It plays from there on any page. */
export const ICONS_SITE = 'https://icons.fluidfunctionalism.com';

/** The video's three beats, by where each starts in the film (seconds).
 *  The second covers both picks: the metaphor (8s) and the draft (11s). */
export const SKILL_STEPS: { at: number; title: string }[] = [
	{ at: 0, title: 'Ask for a new icon' },
	{ at: 8, title: 'Pick your favourite' },
	{ at: 18, title: 'Use it, ask for more' },
];
export const FILM_LENGTH = 29.5;

/** The highlight's hover rect transition, shared by the corner tabs and the film's steps. */
export const HOVER_TRANSITION = { ...spring.fast, opacity: { duration: 0.08 } };
