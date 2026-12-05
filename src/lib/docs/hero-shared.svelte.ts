// Ported from mickadesign/fluid-functionalism app/docs/skill/hero-shared.tsx @ 033f95e7 (usePlayback, Side, firePointer, useLoop, useScriptCursor, glideStep, clickStep, turns)
// Svelte: the scripted cursor the skill page's examples and the DataTable page's demos play.
// Hooks take and return getters; `rootRef` is a `{ current }` box for `bind:this`, and
// `bind` holds Svelte event attributes to spread on the root. FakeCursor is hero-fake-cursor.svelte.
import { animate, motionValue, type MotionValue } from 'motion';
import { usePreviewPlayback } from './preview-playback.js';
import { useReducedMotion } from '#lib/motion/index.js';

/** Height of every example's frame, so switching tabs never moves the page.
 *  Matches the menu: 5 rows of 36px plus 8px padding top and bottom. */
export const FRAME_H = 196;

/** Mouse events the scripted cursor dispatches, so playback can tell them
 *  apart from a visitor's pointer. */
const scriptedEvents = new WeakSet<Event>();
const fromVisitor = (e: Event) => !scriptedEvents.has(e);

export type RootRef = { current: HTMLDivElement | null };

/** The handlers `usePlayback` hands the example's root. */
export interface PlaybackBind {
	onmouseenter: (e: MouseEvent) => void;
	onmousemove: (e: MouseEvent) => void;
	onpointerdown: (e: PointerEvent) => void;
	onpointerup: () => void;
	onpointercancel: () => void;
	onkeydown: (e: KeyboardEvent) => void;
	onmouseleave: (e: MouseEvent) => void;
	onfocusin: (e: FocusEvent) => void;
	onfocusout: (e: FocusEvent) => void;
}

/** Whether an example should play its script: on screen, motion allowed,
 *  and no visitor inside. A real pointer takes over until it leaves, and
 *  keyboard focus until it moves out, so the script never changes what
 *  someone is tabbing through. Only :focus-visible counts: a mouse click
 *  leaves focus on its button after the pointer has gone. */
export function usePlayback({
	stopOnUse = false,
}: {
	/** Once a visitor has used the example (a press or a key, more than a
	 *  hover), the script never starts again: what they changed stays as
	 *  they left it. */
	stopOnUse?: boolean;
} = {}) {
	const rootRef: RootRef = $state({ current: null });
	// useInView(rootRef, { amount: 0.35 })
	let inView = $state(false);
	$effect(() => {
		const root = rootRef.current;
		if (!root) return;
		const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), {
			threshold: 0.35,
		});
		observer.observe(root);
		return () => observer.disconnect();
	});
	const reduced = useReducedMotion();
	const playback = usePreviewPlayback();
	let pointerInside = $state(false);
	let keyboardInside = $state(false);
	let used = $state(false);
	// What an example opens in a portal (a menu and the layer under it, a
	// drag's ghost) can cover the whole page. A pointer over a portal counts
	// by where it is: inside while over the example's box, outside once past
	// it, unless it came there from the example itself (the visitor's own
	// menu, which they are still using).
	// Svelte: a portal's events don't reach the root here, so only the
	// pointer's own leave and return say where it is.
	let cameFromRoot = false;
	// A finger down in the example, not yet known to be a tap or a scroll.
	let touching = false;
	/** Notes where a visitor's pointer is; true when it is in the example
	 *  (or in something they opened from it). */
	const seen = (e: MouseEvent) => {
		if (!fromVisitor(e)) return false;
		const root = rootRef.current;
		if (!root) return false;
		if (root.contains(e.target as Node)) {
			cameFromRoot = true;
			pointerInside = true;
			return true;
		}
		const box = root.getBoundingClientRect();
		const { clientX: x, clientY: y } = e;
		if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
			pointerInside = true;
			return true;
		}
		if (!cameFromRoot) pointerInside = false;
		return cameFromRoot;
	};
	const bind: PlaybackBind = {
		onmouseenter: seen,
		onmousemove: seen,
		onpointerdown: (e) => {
			// A real press in the example. (Code's own presses, an editor
			// waking its field, are nobody's.)
			if (!seen(e) || !stopOnUse || !e.isTrusted) return;
			// A finger landing may be the start of a page scroll: it counts
			// once it lifts as a tap or a drag, not if the browser takes it for
			// scrolling (pointercancel).
			if (e.pointerType === 'touch') touching = true;
			else used = true;
		},
		onpointerup: () => {
			if (touching) used = true;
			touching = false;
		},
		onpointercancel: () => {
			touching = false;
		},
		// A real key, typed in it. Tab alone only passes through, as a hover does.
		onkeydown: (e) => {
			if (stopOnUse && e.isTrusted && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key))
				used = true;
		},
		onmouseleave: (e) => {
			if (!fromVisitor(e)) return;
			cameFromRoot = false;
			pointerInside = false;
		},
		onfocusin: (e) => {
			keyboardInside = (e.target as Element).matches(':focus-visible');
		},
		onfocusout: (e) => {
			if (!rootRef.current?.contains(e.relatedTarget as Node | null)) keyboardInside = false;
		},
	};
	return {
		rootRef,
		playing: () => playback() && inView && !reduced() && !pointerInside && !keyboardInside && !used,
		bind,
	};
}

export type Side = 'generic' | 'skill';

/** A scripted pointer event, marked as the script's own. */
export function firePointer(
	target: EventTarget,
	type: string,
	at: { x: number; y: number },
	buttons: number,
) {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		button: 0,
		buttons,
		clientX: at.x,
		clientY: at.y,
		pointerType: 'mouse',
		isPrimary: true,
	});
	scriptedEvents.add(event);
	target.dispatchEvent(event);
}

/** A beat before the first step, so an example doesn't start mid-glance. */
const FIRST_STEP_MS = 400;

export type Step = { ms: number; run: () => void };

/** Loops `steps` while `playing`: each step fires its action, then waits its
 *  ms. Every script ends where it began, so the next pass starts clean.
 *  Pausing keeps the position, so the script resumes in place; `reset` then
 *  undoes whatever a step left mid-gesture (a button held down, a "Copied!"
 *  waiting to revert), so a visitor taking over finds the example at rest. */
export function useLoop(playing: () => boolean, steps: () => Step[], reset?: () => void) {
	let index = 0;
	$effect(() => {
		if (!playing()) return;
		let timer: ReturnType<typeof setTimeout>;
		const tick = () => {
			const list = steps();
			const step = list[index];
			step.run();
			index = (index + 1) % list.length;
			timer = setTimeout(tick, step.ms);
		};
		timer = setTimeout(tick, FIRST_STEP_MS);
		return () => {
			clearTimeout(timer);
			reset?.();
		};
	});
}

/** How long the cursor takes to glide to its next target. */
const GLIDE_MS = 500;

/** How long the cursor rests on its target before it presses: long enough
 *  to read the hover it lands on, which on Tabs is a faint pill that
 *  a quicker click would replace before anyone sees it. */
const HOVER_MS = 450;

/** Set on whatever the scripted cursor is over, and on its ancestors, the
 *  way the browser applies :hover. Script can't trigger :hover itself, so
 *  hover styles in the examples read `:is(:hover,[data-script-hover])`. */
const HOVER_ATTR = 'data-script-hover';

export interface Cursor {
	x: MotionValue<number>;
	y: MotionValue<number>;
	scale: MotionValue<number>;
	opacity: MotionValue<number>;
	goto(selector: string | Element, index?: number, offset?: { x?: number; y?: number }): void;
	click(): void;
	tip(): { x: number; y: number };
	press(): void;
	release(cancel?: boolean): void;
}

/** A cursor that glides about its root, in the root's coordinates. `goto`
 *  glides it to the center of the `index`th match of `selector` inside the
 *  root; `click` plays the press. While `playing`, it hovers what it passes
 *  over like a real pointer: the element under its tip gets HOVER_ATTR for
 *  CSS, and the same mouseover, mouseout, and mousemove events a mouse
 *  sends, so hover driven by script (fluid hover) follows it too. */
export function useScriptCursor(
	rootRef: RootRef,
	playing: () => boolean,
	/** A selector for what the cursor hovers outside its root: a menu the
	 *  example opens, which renders in a portal. */
	reach?: string,
): Cursor {
	const x = motionValue(0);
	const y = motionValue(0);
	const scale = motionValue(1);
	// Hidden until it has somewhere to be, so it never flashes at the corner.
	const opacity = motionValue(0);
	let placed = false;
	let hovered: Element | null = null;
	// A press being held (a scripted drag): each move goes to the window as
	// a pointermove, where a drag listens once it has started.
	let held = false;
	// While a press is held, what keeps the visitor's own pointer out of it.
	let shield: (() => void) | null = null;

	$effect(() => {
		const on = playing();
		const fire = (
			target: Element,
			type: string,
			related: Element | null,
			at: { x: number; y: number },
		) => {
			const event = new MouseEvent(type, {
				// Enter and leave don't bubble, as a mouse's don't.
				bubbles: type !== 'mouseenter' && type !== 'mouseleave',
				cancelable: true,
				relatedTarget: related,
				clientX: at.x,
				clientY: at.y,
			});
			scriptedEvents.add(event);
			target.dispatchEvent(event);
		};
		const chain = (el: Element | null) => {
			const out: Element[] = [];
			for (let n = el; n && n !== rootRef.current; n = n.parentElement) out.push(n);
			return out;
		};
		const hoverTo = (next: Element | null, at: { x: number; y: number }) => {
			const prev = hovered;
			if (next === prev) return;
			chain(prev).forEach((n) => n.removeAttribute(HOVER_ATTR));
			chain(next).forEach((n) => n.setAttribute(HOVER_ATTR, ''));
			// Svelte: native enter and leave don't follow synthetic events, so
			// they are sent too, on the element left and the one entered.
			if (prev) {
				fire(prev, 'mouseout', next, at);
				for (const n of chain(prev)) if (!n.contains(next)) fire(n, 'mouseleave', next, at);
			}
			if (next) {
				fire(next, 'mouseover', prev, at);
				for (const n of chain(next).reverse())
					if (!n.contains(prev)) fire(n, 'mouseenter', prev, at);
			}
			hovered = next;
		};
		const tip = () => {
			const box = rootRef.current?.getBoundingClientRect();
			return box ? { x: box.left + x.get(), y: box.top + y.get() } : { x: 0, y: 0 };
		};
		if (!on) {
			hoverTo(null, tip());
			return;
		}
		// x and y change together during a glide; hit-test once per pair.
		let queued = false;
		const update = () => {
			queued = false;
			const root = rootRef.current;
			if (!root || !placed) return;
			const at = tip();
			const hit = document.elementFromPoint(at.x, at.y);
			const next =
				hit && hit !== root && (root.contains(hit) || (reach && hit.closest(reach))) ? hit : null;
			hoverTo(next, at);
			if (next) fire(next, 'mousemove', null, at);
			// On the document's root, as a real pointer's would be (never on the
			// window itself: listeners read the target as a Node), from where it
			// bubbles to the window listeners a drag has set up.
			if (held) firePointer(document.documentElement, 'pointermove', at, 1);
		};
		const schedule = () => {
			if (queued) return;
			queued = true;
			queueMicrotask(update);
		};
		const offX = x.on('change', schedule);
		const offY = y.on('change', schedule);
		// The cursor sits on the page and scrolls with it: what is under its
		// tip is the same, but at another place in the window, and hover that
		// remembers where the pointer was (a table's, which follows a scroll)
		// must hear the new one.
		window.addEventListener('scroll', schedule, { capture: true, passive: true });
		return () => {
			offX();
			offY();
			window.removeEventListener('scroll', schedule, { capture: true });
			hoverTo(null, tip());
		};
	});

	const cursor: Cursor = {
		x,
		y,
		scale,
		opacity,
		/** `offset` moves the target off the element's center, in px: which
		 *  half of a row or a header a carried thing is dropped on. */
		goto(selector, index = 0, offset) {
			const root = rootRef.current;
			// An element is taken as it is: one outside the root (a menu item
			// in a portal), which a selector can't reach.
			const target =
				typeof selector === 'string'
					? root?.querySelectorAll<HTMLElement>(selector)[index]
					: selector;
			if (!root || !target) return;
			const box = root.getBoundingClientRect();
			const to = target.getBoundingClientRect();
			const tx = to.left - box.left + to.width / 2 + (offset?.x ?? 0);
			const ty = to.top - box.top + to.height / 2 + (offset?.y ?? 0);
			// The first time, drift in from just below and right of the target.
			if (!placed) {
				x.set(tx + 24);
				y.set(ty + 24);
				opacity.set(1);
				placed = true;
			}
			const glide = { duration: GLIDE_MS / 1000, ease: 'easeInOut' } as const;
			animate(x, tx, glide);
			animate(y, ty, glide);
		},
		click() {
			animate(scale, [1, 0.8, 1], { duration: 0.2 });
		},
		/** Where the tip is, in the viewport's coordinates. */
		tip() {
			const box = rootRef.current?.getBoundingClientRect();
			return box ? { x: box.left + x.get(), y: box.top + y.get() } : { x: 0, y: 0 };
		},
		/** Presses and holds on whatever is under the tip: the start of a
		 *  drag. The glides that follow carry it; `release` drops it. */
		press() {
			const root = rootRef.current;
			const box = root?.getBoundingClientRect();
			if (!root || !box || !placed) return;
			const at = { x: box.left + x.get(), y: box.top + y.get() };
			const hit = document.elementFromPoint(at.x, at.y);
			if (!hit || !root.contains(hit)) return;
			held = true;
			animate(scale, 0.8, { duration: 0.1 });
			// A drag listens on the window, where the visitor's own pointer
			// is heard too: moving it anywhere on the page would carry what
			// the script holds. Its moves stop here while the press is held
			// (hover runs on mouse events, and still follows it); a real
			// press is the visitor's turn, and the script lets go.
			const block = (e: PointerEvent) => {
				if (!e.isTrusted) return;
				if (e.type === 'pointerdown') cursor.release(true);
				else e.stopPropagation();
			};
			const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;
			types.forEach((type) => window.addEventListener(type, block, true));
			shield = () => types.forEach((type) => window.removeEventListener(type, block, true));
			firePointer(hit, 'pointerdown', at, 1);
		},
		/** Lets go: the drop. `cancel` abandons the drag instead (a visitor
		 *  took over mid-carry), so nothing is left held. */
		release(cancel = false) {
			if (!held) return;
			held = false;
			shield?.();
			shield = null;
			animate(scale, 1, { duration: 0.1 });
			const box = rootRef.current?.getBoundingClientRect();
			const at = box ? { x: box.left + x.get(), y: box.top + y.get() } : { x: 0, y: 0 };
			firePointer(document.documentElement, cancel ? 'pointercancel' : 'pointerup', at, 0);
		},
	};
	return cursor;
}

/** One scripted glide: to the target, then a rest of `restMs` on it before
 *  the next step. */
export function glideStep(cursor: Cursor, selector: string, index: number, restMs = HOVER_MS) {
	return { ms: GLIDE_MS + restMs, run: () => cursor.goto(selector, index) };
}

/** Two steps for one scripted click: glide to the target and rest on it,
 *  then press it and run `act`, then wait `holdMs` before the next step. */
export function clickStep(
	cursor: Cursor,
	selector: string,
	index: number,
	act: () => void,
	holdMs: number,
) {
	return [
		glideStep(cursor, selector, index),
		{
			ms: holdMs,
			run: () => {
				cursor.click();
				act();
			},
		},
	];
}

/** Builds turn-by-turn steps: the generic side plays its whole turn, then
 *  the skill side plays the same one. `turn(side)` returns that side's steps. */
export function turns(setActive: (side: Side) => void, turn: (side: Side) => Step[]): Step[] {
	return (['generic', 'skill'] as const).flatMap((side) => {
		const [first, ...rest] = turn(side);
		return [
			{
				ms: first.ms,
				run: () => {
					setActive(side);
					first.run();
				},
			},
			...rest,
		];
	});
}
