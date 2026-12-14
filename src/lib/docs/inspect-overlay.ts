// Ported from mickadesign/fluid-functionalism lib/docs/InspectOverlay.tsx @ d26eb157 (measuring)
// Svelte: the overlay's measuring helpers, beside inspect-overlay.svelte, which draws it.

/** Space reserved at the top/left of the frame for the rulers. */
export const RULER_TOP = 18;
export const RULER_LEFT = 22;

export interface Strip {
	left: number;
	top: number;
	width: number;
	height: number;
	label: string;
}

/** Raw, unformatted measurements of the inspected element — for consumers
 *  that render their own tooltip (e.g. the token readout on /docs/sizes). */
export interface InspectRaw {
	width: number;
	height: number;
	pt: number;
	pr: number;
	pb: number;
	pl: number;
	gap: number;
	/** Set only when the element directly wraps text. */
	fontSize: number | null;
}

export interface Target {
	left: number;
	top: number;
	width: number;
	height: number;
	content: { left: number; top: number; width: number; height: number };
	padStrips: Strip[];
	gapStrips: Strip[];
	/** Headline: the data-slot name when present (e.g. "card-header"), else the
	 *  raw tag (e.g. "SPAN"). */
	anchor: string;
	meta: string;
	padding: string;
	margin: string;
	gap: string | null;
	/** Type metrics — only set when the element directly wraps text. */
	font: {
		size: string; // "14px / 20px" (font-size / line-height)
		family: string; // first family name, e.g. "Inter"
		weight: string; // variable axes ("wght 550 · opsz 20") or CSS weight
		tracking: string; // letter-spacing
		color: string; // resolved text color as hex
	} | null;
	raw: InspectRaw;
}

export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** Convert a computed `rgb()/rgba()` color to a #rrggbb hex string. */
export function rgbToHex(rgb: string): string {
	const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(rgb);
	if (!m) return rgb;
	const hex = (n: string) => Math.round(parseFloat(n)).toString(16).padStart(2, '0');
	return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`;
}

/** Collapse a T R B L set into the shortest CSS shorthand. */
export function boxShorthand(t: number, r: number, b: number, l: number): string {
	const R = Math.round;
	if (t === r && r === b && b === l) return `${R(t)}px`;
	if (t === b && l === r) return `${R(t)}px ${R(r)}px`;
	return `${R(t)}px ${R(r)}px ${R(b)}px ${R(l)}px`;
}

/** Whether the element directly wraps text (a title, label, paragraph). */
export function wrapsText(el: Element): boolean {
	return Array.from(el.childNodes).some(
		(n) => n.nodeType === 3 && (n.textContent ?? '').trim().length > 0,
	);
}

// Interactive controls are measured whole. Hovering an anonymous inner part —
// a label span, the icon row, the painted background layer — snaps to the
// control, so a button reads as its own box rather than as the SPAN under
// the cursor. Parts that are designed boxes in their own right stay
// inspectable: replaced content (an icon's 16px), named slots, and anything
// that paints a border, background, or padding (a shortcut cap in a row).
const CONTROL_SELECTOR = [
	'button',
	'a[href]',
	'input',
	'select',
	'textarea',
	'summary',
	...[
		'button',
		'link',
		'tab',
		'option',
		'menuitem',
		'menuitemcheckbox',
		'menuitemradio',
		'checkbox',
		'radio',
		'switch',
		'combobox',
		'slider',
		'searchbox',
		'textbox',
		'spinbutton',
		'treeitem',
	].map((role) => `[role="${role}"]`),
].join(',');

const REPLACED = new Set(['svg', 'img', 'video', 'canvas', 'picture', 'iframe']);

function isControl(el: Element): boolean {
	return el.matches(CONTROL_SELECTOR);
}

function isDesignedPart(el: Element): boolean {
	if (REPLACED.has(el.tagName.toLowerCase())) return true;
	// Decorative layers (a button's inset background) belong to the control.
	if (el.getAttribute('aria-hidden') === 'true') return false;
	if (el.hasAttribute('data-slot')) return true;
	const cs = getComputedStyle(el);
	const px = (v: string) => parseFloat(v) || 0;
	if (px(cs.paddingTop) + px(cs.paddingRight) + px(cs.paddingBottom) + px(cs.paddingLeft) > 0)
		return true;
	if (
		px(cs.borderTopWidth) +
			px(cs.borderRightWidth) +
			px(cs.borderBottomWidth) +
			px(cs.borderLeftWidth) >
		0
	)
		return true;
	if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')
		return true;
	return cs.backgroundImage !== 'none';
}

/** The element to measure for a hit: the hit itself, or the control it is an
 *  anonymous part of. The climb never leaves the preview (`root`) and stops
 *  at a designed part on the way, which keeps a padded inner box its own. */
export function snapToControl(hit: HTMLElement, root: Element): HTMLElement {
	// An icon is one designed unit: a hit on one of its paths measures the
	// outermost <svg> (the 16px the size ladder speaks of), not the path.
	let svg = (hit as unknown as SVGElement).ownerSVGElement;
	while (svg?.ownerSVGElement) svg = svg.ownerSVGElement;
	if (svg) hit = svg as unknown as HTMLElement;
	if (isControl(hit) || isDesignedPart(hit)) return hit;
	for (let n = hit.parentElement; n && n !== root && n !== document.body; n = n.parentElement) {
		if (isControl(n)) return n;
		if (isDesignedPart(n)) return hit;
	}
	return hit;
}

/** Measures `el` (and the hovered `part` inside it) relative to the frame's
 *  interior. */
export function measureTarget(frame: HTMLElement, el: HTMLElement, part: HTMLElement = el): Target {
	const fRect = frame.getBoundingClientRect();
	const iLeft = fRect.left + frame.clientLeft;
	const iTop = fRect.top + frame.clientTop;

	const r = el.getBoundingClientRect();
	const cs = getComputedStyle(el);
	const pt = parseFloat(cs.paddingTop) || 0;
	const pr = parseFloat(cs.paddingRight) || 0;
	const pb = parseFloat(cs.paddingBottom) || 0;
	const pl = parseFloat(cs.paddingLeft) || 0;
	const mt = parseFloat(cs.marginTop) || 0;
	const mr = parseFloat(cs.marginRight) || 0;
	const mb = parseFloat(cs.marginBottom) || 0;
	const ml = parseFloat(cs.marginLeft) || 0;

	const left = r.left - iLeft;
	const top = r.top - iTop;
	const width = r.width;
	const height = r.height;

	const padStrips: Strip[] = [];
	if (pt > 0) padStrips.push({ left, top, width, height: pt, label: String(Math.round(pt)) });
	if (pb > 0)
		padStrips.push({
			left,
			top: top + height - pb,
			width,
			height: pb,
			label: String(Math.round(pb)),
		});
	if (pl > 0)
		padStrips.push({
			left,
			top: top + pt,
			width: pl,
			height: height - pt - pb,
			label: String(Math.round(pl)),
		});
	if (pr > 0)
		padStrips.push({
			left: left + width - pr,
			top: top + pt,
			width: pr,
			height: height - pt - pb,
			label: String(Math.round(pr)),
		});

	// The gap the hovered part sits in: a snapped control may hold only a
	// layout row (a button's icon + label), so the strips come from the
	// nearest flex/grid container on the way up from the part.
	let gapHost: HTMLElement = el;
	let gapCs = cs;
	for (let n: HTMLElement | null = part; n && n !== el; n = n.parentElement) {
		const ncs = getComputedStyle(n);
		if ((ncs.display.includes('flex') || ncs.display.includes('grid')) && n.children.length > 1) {
			gapHost = n;
			gapCs = ncs;
			break;
		}
	}
	const gapStrips: Strip[] = [];
	const isFlex = gapCs.display.includes('flex') || gapCs.display.includes('grid');
	if (isFlex) {
		const kids = Array.from(gapHost.children).map((k) => k.getBoundingClientRect());
		for (let i = 0; i < kids.length - 1; i++) {
			const a = kids[i];
			const b = kids[i + 1];
			const hGap = b.left - a.right;
			const vGap = b.top - a.bottom;
			if (hGap > 1) {
				gapStrips.push({
					left: a.right - iLeft,
					top: Math.min(a.top, b.top) - iTop,
					width: hGap,
					height: Math.max(a.height, b.height),
					label: String(Math.round(hGap)),
				});
			} else if (vGap > 1) {
				gapStrips.push({
					left: Math.min(a.left, b.left) - iLeft,
					top: a.bottom - iTop,
					width: Math.max(a.width, b.width),
					height: vGap,
					label: String(Math.round(vGap)),
				});
			}
		}
	}

	const tag = el.tagName.toLowerCase();
	const slot = el.getAttribute('data-slot');
	// Lead with the semantic part name when there is one; fall back to the
	// raw tag otherwise.
	const anchor = slot ?? el.tagName;

	const flexDir = cs.display.includes('flex')
		? ` ${cs.flexDirection.startsWith('column') ? 'col' : 'row'}`
		: '';
	// The tag leads the meta line only when the anchor is a slot name —
	// otherwise the anchor already *is* the tag, so listing it again repeats.
	const meta = `${slot ? `${tag} · ` : ''}${cs.display}${flexDir} · ${Math.round(width)} × ${Math.round(height)}`;

	const gapVal = Math.max(parseFloat(gapCs.columnGap) || 0, parseFloat(gapCs.rowGap) || 0);

	// Type metrics come from the hovered part when it is the text itself (a
	// snapped button's label), else from the element when it directly wraps
	// text — never from a layout container that merely inherits a font.
	const textEl = wrapsText(part) ? part : wrapsText(el) ? el : null;
	const tcs = textEl === el ? cs : textEl ? getComputedStyle(textEl) : null;
	let font: Target['font'] = null;
	if (tcs) {
		const sizePx = Math.round(parseFloat(tcs.fontSize));
		const lh =
			tcs.lineHeight === 'normal' ? 'normal' : `${Math.round(parseFloat(tcs.lineHeight))}px`;
		const family = tcs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
		const tracking =
			tcs.letterSpacing === 'normal' || tcs.letterSpacing === '0px' ? '0' : tcs.letterSpacing;
		// FF drives weight through variable-font axes, so the CSS font-weight
		// reads a flat 400 — surface the axes (wght/opsz) when present.
		const fvs = tcs.fontVariationSettings;
		let weight = tcs.fontWeight;
		if (fvs && fvs !== 'normal') {
			const wght = /wght["'\s]+([\d.]+)/.exec(fvs)?.[1];
			const opsz = /opsz["'\s]+([\d.]+)/.exec(fvs)?.[1];
			const parts = [wght ? `wght ${wght}` : null, opsz ? `opsz ${opsz}` : null].filter(Boolean);
			if (parts.length) weight = parts.join(' · ');
		}
		font = {
			size: `${sizePx}px / ${lh}`,
			family,
			weight,
			tracking,
			color: rgbToHex(tcs.color),
		};
	}

	const rawFontSize = tcs ? parseFloat(tcs.fontSize) : null;

	return {
		left,
		top,
		width,
		height,
		raw: { width, height, pt, pr, pb, pl, gap: gapVal, fontSize: rawFontSize },
		content: {
			left: left + pl,
			top: top + pt,
			width: Math.max(0, width - pl - pr),
			height: Math.max(0, height - pt - pb),
		},
		padStrips,
		gapStrips,
		anchor,
		meta,
		padding: boxShorthand(pt, pr, pb, pl),
		margin: boxShorthand(mt, mr, mb, ml),
		gap: isFlex && gapVal > 0 ? `${Math.round(gapVal)}px` : null,
		font,
	};
}

/** The deepest element under the cursor that belongs to the demo in
 *  `content`, or undefined. */
export function hitInContent(
	content: HTMLElement,
	clientX: number,
	clientY: number,
): HTMLElement | undefined {
	// Deepest element under the cursor that belongs to the component (skip
	// the overlay's own UI and the content wrapper itself). Portalled
	// popups the demo has open — menus, listboxes — live outside the
	// content subtree but are the demo's too, so anything inside one under
	// the cursor is inspectable as well (a dropdown held open through the
	// Inspect toggle can be measured item by item). Tooltips stay excluded:
	// role="tooltip" never matches, so the inspector can't chase its own
	// readout. Degenerate boxes — the invisible text-box-trim sizer spans
	// report ~0 height — measure as noise, so fall through to the next
	// element in the stack.
	const stack = document.elementsFromPoint(clientX, clientY);
	return stack.find((e) => {
		const inContent = content.contains(e) && e !== content;
		if (!inContent) {
			// Portalled popups are only inspectable when THIS demo owns them:
			// the popup must be labelled by (aria-labelledby) or controlled
			// from (aria-controls) a trigger inside this preview's content.
			// A menu opened by site chrome or an adjacent preview fails both
			// checks and stays out of scope.
			const popup = e.closest('[role="menu"],[role="listbox"]');
			if (!popup) return false;
			const labelId = popup.getAttribute('aria-labelledby');
			const label = labelId ? document.getElementById(labelId) : null;
			const labelledFromHere = !!label && content.contains(label);
			const controlledFromHere =
				!!popup.id && !!content.querySelector(`[aria-controls="${CSS.escape(popup.id)}"]`);
			if (!labelledFromHere && !controlledFromHere) return false;
		}
		if (e.closest('[data-inspect-ui]')) return false;
		const r = e.getBoundingClientRect();
		return r.width >= 1 && r.height >= 1;
	}) as HTMLElement | undefined;
}

export interface Tick {
	pos: number;
	value: number;
	inComp: boolean;
	labeled: boolean;
}

// Ruler grid: ticks every 8px anchored at the component's 0,0. Numbers show
// only at 8px multiples that fall inside the component; ticks continue over
// the surrounding background at low contrast, without numbers.
const STEP = 8;
const LABEL_STEP = 32;

export function rulerTicks(origin: number, extent: number, total: number, has: boolean): Tick[] {
	const out: Tick[] = [];
	if (!has || total <= 0) return out;
	const startK = Math.ceil((0 - origin) / STEP);
	const endK = Math.floor((total - origin) / STEP);
	for (let k = startK; k <= endK; k++) {
		const pos = origin + k * STEP;
		const value = k * STEP;
		const inComp = value >= 0 && value <= extent + 0.5;
		out.push({ pos, value, inComp, labeled: inComp && value % LABEL_STEP === 0 });
	}
	return out;
}
