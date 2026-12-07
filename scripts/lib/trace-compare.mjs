// Compares two per-frame motion traces: ours against upstream's. Shared by the visual check's
// hand-written cases (scripts/visual-check.mjs) and the motion sweep (scripts/motion-sweep.mjs).
//
// A trace is a list of frames, [ms since the action, samples], where samples[i] is element i's
// values on that frame, or null where it was not shown. Numeric channels (o, x, y, w, h, r)
// compare by distance; array channels (bg, fg: sRGB bytes) by their worst byte.
//
// Ours passes when, at every frame, each value lies within the channel's tolerance of the
// range upstream's curve covers within TIME_SLACK_MS of that moment: a wrong spring, a missing
// exit or a missing layout animation leaves that tube, while a frame of scheduling difference
// (React commits a frame after Svelte does) stays inside it. Each curve is timed from its own
// first movement, so a slow machine that takes longer to mount a popup does not shift it; a
// start more than START_SLACK_MS off upstream's fails on its own. An element that leaves at
// full opacity where upstream's faded first is reported as a cut.

export const TIME_SLACK_MS = 20;
export const EDGE_OPACITY = 0.3;
export const START_SLACK_MS = 250;
/** @type {Record<string, number>} */
export const TOL = { o: 0.06, x: 3, y: 3, w: 3, h: 3, r: 4, bg: 16, fg: 16, d: 0.08 };

/** @typedef {Array<[number, Array<null | Record<string, any>>]>} Frames */

/**
 * The opacity of element `i` on its last frame before it first leaves, and on its first frame
 * after it first arrives (null where it does neither).
 * @param {Frames} frames
 * @param {number} i
 * @param {number} [span]
 */
export function edges(frames, i, span = 1) {
	/** @type {{ exit: number | null, enter: number | null }} */
	const out = { exit: null, enter: null };
	for (let k = 1; k < frames.length; k++) {
		const prev = frames[k - 1][1][i] ?? null;
		const cur = frames[k][1][i] ?? null;
		// With a span over 1, the lowest of the last `span` frames before it left (the highest
		// of the first `span` after it came): a frame of scheduling either way.
		if (out.exit === null && prev !== null && cur === null)
			out.exit = Math.min(...frames.slice(Math.max(k - span, 0), k).map(([, e]) => e[i]?.o ?? 1));
		if (out.enter === null && prev === null && cur !== null)
			out.enter = Math.max(...frames.slice(k, k + span).map(([, e]) => e[i]?.o ?? 0));
	}
	return out;
}

/**
 * The highest opacity element `i` shows within `ms` before it first leaves (after it first
 * arrives): how far an exit's end (an entry's start) can move inside the time slack. On a
 * short ease-in fade the last frame before an element goes can read anywhere from 0 to ~0.4,
 * depending on where the frame boundary falls, so one side ending a frame sooner is not a cut.
 * @param {Frames} frames
 * @param {number} i
 * @param {number} ms
 */
export function edgeWindow(frames, i, ms) {
	/** @type {{ exit: number | null, enter: number | null }} */
	const out = { exit: null, enter: null };
	for (let k = 1; k < frames.length; k++) {
		const prev = frames[k - 1][1][i] ?? null;
		const cur = frames[k][1][i] ?? null;
		if (out.exit === null && prev !== null && cur === null) {
			const t = frames[k][0];
			const near = frames.slice(0, k).filter(([at, e]) => at >= t - ms && e[i]);
			out.exit = Math.max(prev.o ?? 1, ...near.map(([, e]) => e[i]?.o ?? 1));
		}
		if (out.enter === null && prev === null && cur !== null) {
			const t = frames[k][0];
			const near = frames.slice(k).filter(([at, e]) => at <= t + ms && e[i]);
			out.enter = Math.max(cur.o ?? 0, ...near.map(([, e]) => e[i]?.o ?? 0));
		}
	}
	return out;
}

/** @param {any} a @param {any} b */
const differs = (a, b) =>
	Array.isArray(a)
		? a.some((/** @type {number} */ v, /** @type {number} */ j) => v !== b?.[j])
		: Math.abs(a - b) > 0.01;

/**
 * When the motion starts: the first frame at or after the action where a shown element moved,
 * changed opacity or colour, or went away. An element that only appeared does not start it,
 * since how long a click takes to mount a popup is the machine's speed, not the animation.
 * @param {Frames} frames
 */
export function motionStart(frames) {
	for (let k = 1; k < frames.length; k++) {
		const [t, cur] = frames[k];
		if (t < 0) continue;
		const prev = frames[k - 1][1];
		const moved = cur.some((c, i) => {
			const p = prev[i] ?? null;
			if (p === null) return false;
			if (c === null) return true;
			return Object.keys(c).some((key) => differs(c[key], p[key]));
		});
		// The frame before the first change is where the motion began.
		if (moved) return Math.max(frames[k - 1][0], 0);
	}
	return 0;
}

/**
 * A trace timed from its own motion start.
 * @param {Frames} frames
 * @returns {Frames}
 */
export const fromMotionStart = (frames) => {
	const t0 = motionStart(frames);
	return frames.map(([t, els]) => [t - t0, els]);
};

/**
 * For each of our frames, the best upstream frame within TIME_SLACK_MS. Returns the problems
 * found: the worst miss per channel and where it happened, cut exits, popped entrances, and
 * frames where one side showed an element the other did not.
 * @param {Frames} oursRaw
 * @param {Frames} theirsRaw
 * @param {{ names?: string[], slack?: number, frames?: number }} [o] `names` for the elements,
 *   for the report; `slack`, the time window to look for upstream's value in (TIME_SLACK_MS);
 *   `frames`, on how many of our frames a channel must leave the tube to count (1); `gone`,
 *   whether a frame where upstream's element is not shown counts as that element at opacity 0
 *   (true where the sampler drops fully transparent elements, so a fade's last frames end in
 *   absence rather than 0); `own`, a window (ms) of our own frames whose values all count as
 *   ours at that moment (0: just the frame). On a curve that starts steeply (an ease-out
 *   fade from 0), where in a frame each site's sample lands moves the value a long way, and
 *   our frame just before or after is as much our curve as this one.
 */
export function compareFrames(
	oursRaw,
	theirsRaw,
	{ names, slack = TIME_SLACK_MS, frames = 1, gone = false, own = 0 } = {},
) {
	/** @param {number} i */
	const label = (i) => (names ? names[i] : `element ${i}`);
	/** @type {string[]} */
	const problems = [];
	const lag = motionStart(oursRaw) - motionStart(theirsRaw);
	if (Math.abs(lag) > START_SLACK_MS)
		problems.push(
			`starts ${Math.round(Math.abs(lag))}ms ${lag > 0 ? 'later' : 'sooner'} than upstream`,
		);
	const ours = fromMotionStart(oursRaw);
	const theirs = fromMotionStart(theirsRaw);
	const lastT = Math.min(ours.at(-1)?.[0] ?? 0, theirs.at(-1)?.[0] ?? 0);
	/** @type {Record<string, { miss: number, at: number, el: number }>} */
	const worst = {};
	/** @type {Record<string, Array<{ miss: number, at: number, el: number }>>} */
	const misses = {};
	let presenceMisses = 0;
	/** @type {number | null} */
	let firstPresenceMiss = null;
	/** @type {number | null} */
	let firstPresenceEl = null;
	for (const [t, els] of ours) {
		if (t < 0) continue;
		if (t > lastT) break;
		const mineNear = own ? ours.filter(([u]) => Math.abs(u - t) <= own) : [[t, els]];
		// Upstream's frames within TIME_SLACK_MS of this one, plus the frame on either side of
		// that window, so a dropped frame on a slow machine still leaves a bracket.
		const lo = theirs.findLastIndex(([u]) => u < t - slack);
		const hi = theirs.findIndex(([u]) => u > t + slack);
		const near = theirs.slice(Math.max(lo, 0), hi < 0 ? theirs.length : hi + 1);
		if (!near.length) continue;
		const count = Math.max(els.length, ...near.map(([, e]) => e.length));
		for (let i = 0; i < count; i++) {
			const mine = els[i] ?? null;
			const cands = near.map(([, e]) => e[i] ?? null);
			if (mine === null) {
				if (cands.every((c) => c !== null)) {
					presenceMisses++;
					firstPresenceMiss ??= t;
					firstPresenceEl ??= i;
				}
				continue;
			}
			const present = /** @type {Array<Record<string, any>>} */ (cands.filter((c) => c !== null));
			if (gone && present.length && present.length < cands.length)
				present.push({ ...present[0], o: 0 });
			if (!present.length) {
				presenceMisses++;
				firstPresenceMiss ??= t;
				firstPresenceEl ??= i;
				continue;
			}
			// The curve passes through every value between the bracketing frames, so ours is
			// on it when it lies within their range (when our values over `own` reach it).
			/** @param {number[]} as @param {number[]} bs */
			const outside = (as, bs) =>
				Math.max(0, Math.min(...bs) - Math.max(...as), Math.min(...as) - Math.max(...bs));
			const mineAll = /** @type {Array<Record<string, any>>} */ (
				mineNear.map(([, e]) => e[i] ?? null).filter((c) => c !== null)
			);
			for (const key of Object.keys(mine)) {
				const tol = TOL[key];
				if (tol === undefined) continue;
				const theirsHave = present.filter((c) => c[key] !== undefined);
				if (!theirsHave.length) continue;
				const mineHave = mineAll.filter((c) => c[key] !== undefined);
				const off = Array.isArray(mine[key])
					? Math.max(
							...mine[key].map((/** @type {number} */ _, /** @type {number} */ j) =>
								outside(
									mineHave.map((c) => c[key][j]),
									theirsHave.map((c) => c[key][j]),
								),
							),
						)
					: outside(
							mineHave.map((c) => c[key]),
							theirsHave.map((c) => c[key]),
						);
				const miss = off / tol;
				if (miss > 1) (misses[key] ??= []).push({ miss, at: Math.round(t), el: i });
				if (!worst[key] || miss > worst[key].miss) worst[key] = { miss, at: Math.round(t), el: i };
			}
		}
	}
	// The popup-exit test, on both curves: the opacity an element had on its last frame before
	// it went (or its first frame after it came) should match upstream's. A cut exit leaves at
	// full opacity where upstream faded out first.
	const count = Math.max(...ours.map(([, e]) => e.length), ...theirs.map(([, e]) => e.length), 0);
	for (let i = 0; i < count; i++) {
		const a = edges(ours, i);
		const b = edges(theirs, i, gone ? 2 : 1);
		const w = edgeWindow(theirs, i, slack);
		if (
			b.exit !== null &&
			a.exit !== null &&
			a.exit - b.exit > EDGE_OPACITY &&
			a.exit - (w.exit ?? b.exit) > EDGE_OPACITY
		)
			problems.push(
				`cut: ${label(i)} vanished at opacity ${a.exit.toFixed(2)}, upstream faded to ${b.exit.toFixed(2)} first`,
			);
		if (
			b.enter !== null &&
			a.enter !== null &&
			a.enter - b.enter > EDGE_OPACITY &&
			a.enter - (w.enter ?? b.enter) > EDGE_OPACITY
		)
			problems.push(
				`popped: ${label(i)} appeared at opacity ${a.enter.toFixed(2)}, upstream faded in from ${b.enter.toFixed(2)}`,
			);
	}
	if (presenceMisses > 2)
		problems.push(
			`shown/hidden differs on ${presenceMisses} frames, first at ${Math.round(firstPresenceMiss ?? 0)}ms (${label(firstPresenceEl ?? 0)})`,
		);
	for (const [key, w] of Object.entries(worst))
		// Persistence counts frames, not misses: two elements off on one frame are one frame.
		if (w.miss > 1 && new Set(misses[key]?.map((m) => m.at)).size >= frames)
			problems.push(
				`${key} off by ${(w.miss * TOL[key]).toFixed(key === 'o' ? 2 : 1)} at ${w.at}ms (${label(w.el)}, tolerance ${TOL[key]})`,
			);
	return problems;
}
