// In-page halves of the motion sweep (scripts/motion-sweep.mjs). Each function here runs in
// the browser through page.evaluate, so it may use nothing from outside its own body.

/**
 * The interactive controls of one preview stage (or of the popups open outside it), in
 * document order, each named so the same control can be found again on the other site:
 * by role, accessible-ish name (whitespace dropped: JSX and Svelte break text differently)
 * and its place among controls with the same role and name. With `pick`, also marks that
 * control with data-ms-target, so Playwright can reach it.
 * @param {{ stage: number, scope: 'stage' | 'popup', pick?: { role: string, name: string, n: number } }} o
 * @returns {Array<{ role: string, name: string, n: number, group: string, cursor: string, away: boolean }>}
 */
export function listTargets({ stage, scope, pick }) {
	for (const old of document.querySelectorAll('[data-ms-target]'))
		old.removeAttribute('data-ms-target');
	const st = document.querySelectorAll('[data-preview-stage]')[stage];
	if (!st) return [];
	// The top-level layers beside the stage, opening a `display: contents` app root (as in
	// arm; each function here runs in the page on its own, so it can't share a helper).
	/** @param {Element} el @returns {Element[]} */
	const top = (el) =>
		[...el.children].flatMap((c) =>
			['SCRIPT', 'STYLE', 'TEMPLATE', 'LINK'].includes(c.tagName)
				? []
				: c.contains(st) && getComputedStyle(c).display === 'contents'
					? top(c)
					: c.contains(st)
						? []
						: [c],
		);
	const roots = scope === 'stage' ? [st] : top(document.body);
	const SEL = [
		'button',
		'a[href]',
		'input:not([type="hidden"])',
		'textarea',
		'[role="button"]',
		'[role="switch"]',
		'[role="checkbox"]',
		'[role="radio"]',
		'[role="tab"]',
		'[role="slider"]',
		'[role="menuitem"]',
		'[role="menuitemcheckbox"]',
		'[role="menuitemradio"]',
		'[role="option"]',
		'[role="combobox"]',
		'[role="treeitem"]',
		'[contenteditable="true"]',
		'[data-slot="context-menu-trigger"]',
	].join(',');
	/** @param {Element} el */
	const roleOf = (el) => {
		// An area that opens a menu on right-click: no role of its own.
		if (el.getAttribute('data-slot') === 'context-menu-trigger') return 'context-area';
		const r = el.getAttribute('role');
		if (r) return r;
		const tag = el.localName;
		if (tag === 'button') return 'button';
		if (tag === 'a') return 'link';
		if (tag === 'textarea' || el.getAttribute('contenteditable') === 'true') return 'textbox';
		if (tag === 'input') {
			const t = /** @type {HTMLInputElement} */ (el).type;
			if (t === 'checkbox') return 'checkbox';
			if (t === 'file') return 'file';
			if (t === 'radio') return 'radio';
			if (t === 'range') return 'slider';
			if (t === 'button' || t === 'submit' || t === 'reset') return 'button';
			return 'textbox';
		}
		return tag;
	};
	/** @param {string | null | undefined} s */
	const squash = (s) => (s ?? '').replace(/\s+/g, '').slice(0, 40);
	/** @param {Element} el */
	const nameOf = (el) => {
		const label = el.getAttribute('aria-label');
		if (label) return squash(label);
		const by = el.getAttribute('aria-labelledby');
		if (by) {
			const text = by
				.split(/\s+/)
				.map((id) => document.getElementById(id)?.textContent ?? '')
				.join(' ');
			if (text.trim()) return squash(text);
		}
		// A textarea's text is its value as React wrote it (defaultValue); Svelte sets the value
		// only. A value is no name either way.
		const text = el.localName === 'textarea' ? '' : squash(el.textContent);
		if (text) return text;
		// Not a value: it changes as the control is used (a slider's number), and one site's
		// slider is an input that has one where the other's is a span that has none.
		return squash(el.getAttribute('title') ?? el.getAttribute('placeholder'));
	};
	/** @type {Record<string, number>} */
	const seen = {};
	/** @type {Array<{ role: string, name: string, n: number, group: string, cursor: string, away: boolean }>} */
	const out = [];
	for (const root of roots)
		for (const el of root.querySelectorAll(SEL)) {
			const r = el.getBoundingClientRect();
			if (r.width < 2 || r.height < 2) continue;
			const cs = getComputedStyle(el);
			if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
			if (el.closest('[inert], [aria-hidden="true"]')) continue;
			if (/** @type {HTMLButtonElement} */ (el).disabled) continue;
			if (el.getAttribute('aria-disabled') === 'true') continue;
			// Radix marks a disabled slider thumb only with data-disabled (upstream's site renders
			// the Radix slider on its Slider page); Base UI disables the thumb's input.
			if (el.hasAttribute('data-disabled')) continue;
			// A visually hidden input behind a styled control: the control is the target.
			if (el.localName === 'input' && (r.width <= 2 || cs.opacity === '0')) continue;
			const role = roleOf(el);
			const name = nameOf(el);
			const k = `${role}|${name}`;
			seen[k] = (seen[k] ?? -1) + 1;
			const classes = (el.getAttribute('class') ?? '')
				.split(/\s+/)
				.filter((c) => c && !c.startsWith('svelte-'))
				.sort()
				.join(' ');
			if (pick && pick.role === role && pick.name === name && pick.n === seen[k])
				el.setAttribute('data-ms-target', '');
			out.push({
				role,
				name,
				n: seen[k],
				group: `${role}|${classes}`,
				cursor: cs.cursor,
				// A link to another page or tab: pressing it would leave the page under test.
				away:
					el.localName === 'a' &&
					(el.getAttribute('target') === '_blank' ||
						new URL(/** @type {HTMLAnchorElement} */ (el).href, location.href).pathname !==
							location.pathname),
			});
		}
	return out;
}

/**
 * Arms the sampler. On every frame from now on it reads, for every shown element in the
 * stage and in anything portaled out of it (body's other children): its rendered opacity (its
 * own times its ancestors'), its box (relative to the stage), its rotation (its own plus its
 * ancestors'), its background and text colours, and an SVG stroke's dash offset (a
 * check mark drawing in). Each element is named by tag, data-slot, role, aria-label and class
 * list (read once per node), plus its place in document order among the shown elements of
 * that name on that frame: the same names on both sites, since class strings and slots are
 * kept byte for byte, and a part React keeps while Svelte draws it afresh (a button's label
 * coming back after loading) keeps its name.
 *
 * Sampling stops once nothing has changed for `quietMs` after the first `on` event (or after
 * arming, with no `on`), or after `maxMs`. Elements in `ambient` (moving on their own before
 * any action) do not keep it going.
 *
 * `reset` forgets the names read so far (start of a preview).
 * @param {{ stage: number, on: string | null, quietMs: number, minMs: number, maxMs: number, ambient: string[], reset?: boolean }} o
 */
export function arm({ stage, on, quietMs, minMs, maxMs, ambient, reset }) {
	const w = /** @type {any} */ (window);
	if (reset || !w.__msKeys) w.__msKeys = new WeakMap();
	/** @type {WeakMap<Element, string>} */
	const keyCache = w.__msKeys;
	const st = document.querySelectorAll('[data-preview-stage]')[stage];
	const skip = new Set(ambient);
	// An element with a role goes by it rather than its tag: Base UI's React parts and ours
	// may render a role on different tags (a switch on a button or a span). Icon libraries'
	// own classes are left out: the site's icons are a setting, and upstream's default set is
	// not ours to ship.
	const ICON = /^(lucide|tabler-icon|hugeicon)/;
	// Base UI's own marker classes and a presentation role are the primitive's bookkeeping.
	const OWN = /^(svelte-|base-ui-)/;
	/** @param {Element} el */
	const keyOf = (el) => {
		const role = el.getAttribute('role');
		const r = role === 'presentation' || role === 'none' ? '' : (role ?? '');
		// A part with a data-slot goes by it: the slot names the part on both sites, and its
		// class string is the parity check's business (upstream's site composes some items
		// from its Radix flavor, whose classes differ from the Base UI flavor's).
		const slot = el.getAttribute('data-slot');
		if (slot) return ['', slot, r, el.getAttribute('aria-label') ?? '', ''].join('|');
		return [
			r ? '' : el.localName,
			el.getAttribute('data-slot') ?? '',
			r,
			el.getAttribute('aria-label') ?? '',
			(el.getAttribute('class') ?? '')
				.split(/\s+/)
				.filter((c) => c && !OWN.test(c) && !ICON.test(c))
				.sort()
				.join(' '),
		].join('|');
	};
	const LEAF = new Set([
		'img',
		'svg',
		'video',
		'canvas',
		'input',
		'textarea',
		'select',
		'iframe',
		'hr',
	]);
	/**
	 * Whether an element draws anything of its own. A box that draws nothing (a wrapper, a
	 * scrollbar track with no thumb) is layout: its children carry any motion it has, and the
	 * two sites may wrap things differently.
	 * @param {Element} el
	 * @param {CSSStyleDeclaration} cs
	 */
	const paints = (el, cs) => {
		if (LEAF.has(el.localName) || el.hasAttribute('pathLength')) return true;
		if (!/rgba\([^)]*,\s*0\)|transparent/.test(cs.backgroundColor)) return true;
		if (cs.backgroundImage !== 'none' || cs.boxShadow !== 'none') return true;
		if (
			(parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') ||
			(parseFloat(cs.borderRightWidth) > 0 && cs.borderRightStyle !== 'none') ||
			(parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none') ||
			(parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== 'none')
		)
			return true;
		if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) return true;
		for (const c of el.childNodes) if (c.nodeType === 3 && c.textContent?.trim()) return true;
		return false;
	};
	/** @param {string} t */
	const rotation = (t) => {
		if (!t || t === 'none') return 0;
		const m = t.match(/matrix(3d)?\(([^)]+)\)/);
		if (!m) return 0;
		const v = m[2].split(',').map(Number);
		return Math.round(((Math.atan2(v[1], v[0]) * 180) / Math.PI) * 10) / 10;
	};
	const SVG_STROKE = new Set(['path', 'circle', 'line', 'polyline', 'rect', 'ellipse', 'polygon']);
	const state = {
		t0: /** @type {number | null} */ (null),
		armedAt: performance.now(),
		times: /** @type {number[]} */ ([]),
		/** id -> sample per frame ([o, x, y, w, h, r, bg, fg, d] or null) */
		tracks: /** @type {Record<string, Array<any[] | null>>} */ ({}),
		/** id -> nearest shown ancestor's id at first sight */
		parents: /** @type {Record<string, string | null>} */ ({}),
		/** ids in the order first seen */
		order: /** @type {string[]} */ ([]),
		lastChange: performance.now(),
		done: false,
	};
	w.__ms = state;
	if (!st) {
		state.done = true;
		return false;
	}
	if (on)
		addEventListener(on, () => (state.t0 ??= performance.now()), { capture: true, once: true });
	else state.t0 = state.armedAt;
	const BAD = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'LINK', 'NOSCRIPT', 'META']);
	/** @type {Record<string, string>} */
	let prevSig = {};
	const tick = () => {
		const now = performance.now();
		const frame = state.times.length;
		state.times.push(now);
		const origin = st.getBoundingClientRect();
		// The stage and every top-level layer beside it: the page's toasts and portals. A
		// wrapper that lays nothing out (SvelteKit's `display: contents` app root) is opened, so
		// a layer inside it counts as top level as it does where the app is `body` itself.
		/** @param {Element} el @returns {Element[]} */
		const top = (el) =>
			[...el.children].flatMap((c) =>
				BAD.has(c.tagName)
					? []
					: c.contains(st) && getComputedStyle(c).display === 'contents'
						? top(c)
						: c.contains(st)
							? []
							: [c],
			);
		const roots = [st, ...top(document.body)];
		/** @type {Map<Element, { o: number, rot: number, loop: boolean }>} */
		const info = new Map();
		/** @type {Record<string, string>} */
		const sig = {};
		/** @type {Map<Element, any[]>} */
		const samples = new Map();
		for (const root of roots) {
			// The root's ancestors' opacity.
			let o = 1;
			for (let e = root.parentElement; e && e !== document.documentElement; e = e.parentElement) {
				const cs = getComputedStyle(e);
				o *= Number(cs.opacity);
			}
			info.set(/** @type {Element} */ (root.parentElement ?? document.body), {
				o,
				rot: 0,
				loop: false,
			});
			const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
				acceptNode: (n) => {
					const el = /** @type {Element} */ (n);
					if (BAD.has(el.tagName)) return NodeFilter.FILTER_REJECT;
					if (getComputedStyle(el).display === 'none') return NodeFilter.FILTER_REJECT;
					// An icon's insides are its library's drawing, not motion: only a stroke that
					// draws itself in (pathLength, a check mark) is sampled.
					if (/** @type {SVGElement} */ (el).ownerSVGElement && !el.hasAttribute('pathLength'))
						return NodeFilter.FILTER_SKIP;
					return NodeFilter.FILTER_ACCEPT;
				},
			});
			for (
				let n = /** @type {Element | null} */ (root);
				n;
				n = /** @type {Element | null} */ (walker.nextNode())
			) {
				const el = n;
				const cs = getComputedStyle(el);
				const up = info.get(/** @type {Element} */ (el.parentElement)) ?? {
					o: 1,
					rot: 0,
					loop: false,
				};
				// Inside an endless CSS animation (a spinner): where in its cycle it is depends
				// on the frame it mounted on, so only where it is and whether it shows count.
				const loop =
					up.loop ||
					(cs.animationName !== 'none' && cs.animationIterationCount.includes('infinite'));
				// Rotation adds up the tree: a chevron turns inside a wrapper that draws nothing.
				const rot = Math.round((up.rot + rotation(cs.transform)) * 10) / 10;
				const op = up.o * Number(cs.opacity);
				const r = el.getBoundingClientRect();
				// Visually hidden (a form control's 1px input, a screen-reader copy) counts as not
				// shown: each site hides its own.
				// Fully transparent counts as not shown too.
				const shown =
					cs.visibility !== 'hidden' &&
					cs.display !== 'contents' &&
					(r.width > 1 || r.height > 1) &&
					cs.clip !== 'rect(0px, 0px, 0px, 0px)' &&
					cs.clipPath !== 'inset(50%)' &&
					op >= 0.01 &&
					paints(el, cs);
				info.set(el, { o: op, rot, loop });
				if (!shown) continue;
				// Relative to the stage, fixed layers too: one site may position a popup with
				// `fixed` where the other uses `absolute`, and both sites put the stage at the
				// same place in the viewport (prepare in motion-sweep.mjs).
				const ox = origin.x;
				const oy = origin.y;
				// A stroke's dash offset as a share of its pathLength, so 0.08 means the same on
				// a check mark and a ring.
				const length = parseFloat(el.getAttribute('pathLength') ?? '') || 1;
				// An element inside an endless animation counts by being there: its box breathes
				// with the cycle too (a spinner's ring), and its parent's box places it.
				const s = [
					loop ? 1 : Math.round(op * 100) / 100,
					loop ? 0 : Math.round((r.x - ox) * 10) / 10,
					loop ? 0 : Math.round((r.y - oy) * 10) / 10,
					loop ? 0 : Math.round(r.width * 10) / 10,
					loop ? 0 : Math.round(r.height * 10) / 10,
					loop ? 0 : rot,
					cs.backgroundColor,
					cs.color,
					SVG_STROKE.has(el.localName) && !loop
						? Math.round((parseFloat(cs.strokeDashoffset || '0') / length) * 100) / 100
						: 0,
				];
				samples.set(el, s);
			}
		}
		// Name this frame's elements, in document order, counting the preview's own and the
		// popups' apart: a highlight that shows in one but not the other must not renumber the
		// other's.
		/** @type {Record<string, number>} */
		const counts = {};
		/** @type {Map<Element, string>} */
		const ids = new Map();
		for (const el of samples.keys()) {
			let key = keyCache.get(el);
			if (key === undefined) keyCache.set(el, (key = keyOf(el)));
			const scoped = `${st.contains(el) ? '' : 'popup '}${key}`;
			counts[scoped] = (counts[scoped] ?? -1) + 1;
			ids.set(el, `${scoped}#${counts[scoped]}`);
		}
		for (const [el, s] of samples) {
			const id = /** @type {string} */ (ids.get(el));
			if (!(id in state.tracks)) {
				state.tracks[id] = Array.from({ length: frame }, () => null);
				state.order.push(id);
				let p = el.parentElement;
				while (p && !samples.has(p)) p = p.parentElement;
				state.parents[id] = p ? (ids.get(p) ?? null) : null;
			}
			state.tracks[id].push(s);
			if (!skip.has(id)) sig[id] = s.join(',');
		}
		for (const id of state.order) if (state.tracks[id].length <= frame) state.tracks[id].push(null);
		// Anything new, gone or changed since the last frame keeps the sampler going.
		const keys = Object.keys(sig);
		const changed =
			frame > 0 &&
			(keys.length !== Object.keys(prevSig).length || keys.some((k) => sig[k] !== prevSig[k]));
		if (changed) state.lastChange = now;
		prevSig = sig;
		const from = state.t0;
		const stop =
			(from !== null && now - from > minMs && now - Math.max(state.lastChange, from) > quietMs) ||
			(from !== null && now - from > maxMs) ||
			now - state.armedAt > maxMs + 4000;
		if (stop) state.done = true;
		else requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
	return true;
}

/**
 * Packs what the sampler took: the first frame of every element (`base`), the per-frame
 * track of every element that changed, and, for an element that only moved along with its
 * nearest shown ancestor (a popup's children as it slides in), just that ancestor and its
 * offset (`rigid`), so a trace can be rebuilt for any element without storing every one.
 * Colours become sRGB bytes. Frames are timed from the action.
 * @param {{ ambient: string[] }} o
 */
export function collect({ ambient }) {
	const s = /** @type {any} */ (window).__ms;
	const t0 = s.t0 ?? s.armedAt;
	const paint = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext(
		'2d',
		{ willReadFrequently: true },
	);
	/** @type {Map<string, number[]>} */
	const colors = new Map();
	/** @param {string} c */
	const rgba = (c) => {
		let v = colors.get(c);
		if (v) return v;
		if (!paint) return [0, 0, 0, 0];
		paint.clearRect(0, 0, 1, 1);
		paint.fillStyle = c;
		paint.fillRect(0, 0, 1, 1);
		v = [...paint.getImageData(0, 0, 1, 1).data];
		colors.set(c, v);
		return v;
	};
	/** @param {any[] | null} x */
	const pack = (x) => (x === null ? null : [...x.slice(0, 6), rgba(x[6]), rgba(x[7]), x[8]]);
	// From the last frame before the action, so an exit's starting values are on record.
	const first = Math.max(s.times.findIndex((/** @type {number} */ t) => t >= t0) - 1, 0);
	const times = s.times
		.slice(first)
		.map((/** @type {number} */ t) => Math.round((t - t0) * 10) / 10);
	const skip = new Set(ambient);
	/** @type {Record<string, any[]>} */
	const base = {};
	/** @type {Record<string, any[]>} */
	const tracks = {};
	/** @type {Record<string, [string, number, number, number, any[]]>} */
	const rigid = {};
	/** @type {string[]} */
	const moved = [];
	for (const id of s.order) {
		const tr = s.tracks[id].slice(first);
		const at0 = tr.find((/** @type {any} */ x) => x !== null) ?? null;
		if (at0 === null) continue;
		const sig = (/** @type {any[] | null} */ x) => (x === null ? 'null' : x.join(','));
		const steady = tr.every((/** @type {any} */ x) => sig(x) === sig(tr[0]));
		if (steady) {
			base[id] = pack(at0);
			continue;
		}
		if (skip.has(id)) continue;
		// Rigid: present exactly when its ancestor is, at a fixed offset and opacity ratio, with
		// its own size, rotation, colours and stroke unchanged.
		const pid = s.parents[id];
		const ptr = pid ? s.tracks[pid]?.slice(first) : null;
		if (ptr) {
			let ref = /** @type {any[] | null} */ (null);
			let ok = true;
			for (let k = 0; k < tr.length && ok; k++) {
				const a = tr[k];
				const p = ptr[k];
				if ((a === null) !== (p === null)) ok = false;
				else if (a !== null && p !== null) {
					const rel = [
						a[1] - p[1],
						a[2] - p[2],
						p[0] > 0.01 ? a[0] / p[0] : null,
						a[3],
						a[4],
						a[5],
						a[6],
						a[7],
						a[8],
					];
					if (!ref) ref = rel;
					else
						ok =
							Math.abs(rel[0] - ref[0]) < 0.6 &&
							Math.abs(rel[1] - ref[1]) < 0.6 &&
							(rel[2] === null || ref[2] === null || Math.abs(rel[2] - ref[2]) < 0.02) &&
							Math.abs(rel[3] - ref[3]) < 0.6 &&
							Math.abs(rel[4] - ref[4]) < 0.6 &&
							Math.abs(rel[5] - ref[5]) < 0.5 &&
							rel[6] === ref[6] &&
							rel[7] === ref[7] &&
							rel[8] === ref[8];
					if (ref && ref[2] === null && rel[2] !== null) ref[2] = rel[2];
				}
			}
			if (ok && ref) {
				rigid[id] = [pid, ref[0], ref[1], ref[2] ?? 1, pack(at0)];
				continue;
			}
		}
		moved.push(id);
		tracks[id] = tr.map(pack);
	}
	return { times, base, tracks, rigid, moved };
}
