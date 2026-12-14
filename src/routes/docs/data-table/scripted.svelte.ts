// Ported from mickadesign/fluid-functionalism app/docs/data-table/scripted.tsx @ d26eb157 (GLIDE, dragSteps, useScriptRows, useScriptFocus, setFieldValue, retypeSteps, useHoldHeight)
// The scripted cursor for this page's demos, as the skill page plays its
// examples: usePlayback / useLoop / useScriptCursor from hero-shared, drawn
// here over the page rather than inside the demo. CursorLayer is cursor-layer.svelte.
// Svelte: hooks take and return getters, and `bind` is the root's event attributes.
import type { Cursor, PlaybackBind, RootRef, Step } from '#lib/docs/hero-shared.svelte.js';

/** How long a glide takes (hero-shared's GLIDE_MS), for steps timed here. */
export const GLIDE = 500;

/** The steps of one scripted drag: glide to `from` and rest on it, press,
 *  carry to `to` (off its center by `offset`, which picks the side it
 *  drops on), let go, then hold `holdMs` on the result. */
export function dragSteps(
	cursor: Cursor,
	from: string,
	to: string,
	offset: { x?: number; y?: number },
	holdMs: number,
): Step[] {
	return [
		{ ms: GLIDE + 450, run: () => cursor.goto(from) },
		{ ms: 250, run: () => cursor.press() },
		{ ms: GLIDE + 350, run: () => cursor.goto(to, 0, offset) },
		{ ms: holdMs, run: () => cursor.release() },
	];
}

/** How long after a key press a focus-taking script stays out. */
const KEY_QUIET_MS = 6000;

/** What a script changes, kept apart from the demo's own rows: the table
 *  shows `rows` (the script's version while there is one), and the
 *  visitor's undo history never holds the script's steps. `change` edits
 *  the script's version, and drops it once it matches the real rows again
 *  (`same`); `clear` drops it when a visitor takes over, so they act on
 *  the rows they can undo. */
export function useScriptRows<T>(real: () => T[], same: (a: T[], b: T[]) => boolean) {
	let layer = $state.raw<T[] | null>(null);
	return {
		get rows() {
			return layer ?? real();
		},
		change(fn: (rows: T[]) => T[]) {
			const next = fn(layer ?? real());
			layer = same(next, real()) ? null : next;
		},
		clear: () => {
			layer = null;
		},
	};
}

/** For a script that has to move focus (a cell's editor and a menu only
 *  exist focused). It takes focus only when nobody holds it (`free`: focus
 *  on the page itself), marks its own focus so playback doesn't read it as
 *  a visitor's keyboard (`bind`, in place of usePlayback's), and hands
 *  focus back to the page when it is done (`giveBack`). */
export function useScriptFocus(rootRef: RootRef, bind: PlaybackBind) {
	const scripting = { current: false };
	// The keyboard is the visitor's. A key pressed while the script holds
	// focus would land in the script's field or menu (Space to scroll the
	// page would type, or pick an item): that one press is dropped, and the
	// script stands down (`paused`, for the demo's play condition) until
	// the keys have been quiet a while.
	let paused = $state(false);
	$effect(() => {
		let timer: ReturnType<typeof setTimeout>;
		const onKey = (e: KeyboardEvent) => {
			if (!e.isTrusted) return;
			if (scripting.current) {
				e.stopImmediatePropagation();
				e.preventDefault();
			}
			paused = true;
			clearTimeout(timer);
			timer = setTimeout(() => (paused = false), KEY_QUIET_MS);
		};
		window.addEventListener('keydown', onKey, true);
		return () => {
			window.removeEventListener('keydown', onKey, true);
			clearTimeout(timer);
		};
	});
	return {
		paused: () => paused,
		bind: {
			...bind,
			onfocusin: (e: FocusEvent) => {
				if (!scripting.current) bind.onfocusin(e);
			},
			// A cell woken by script presses its own editor in turn: a press
			// made by code, which is not a visitor's either.
			onpointerdown: (e: PointerEvent) => {
				if (!scripting.current || e.isTrusted) bind.onpointerdown(e);
			},
		} satisfies PlaybackBind,
		/** Whether the script holds focus now. */
		scripting,
		/** Claims focus for the script; false when a visitor has it. */
		take() {
			const active = document.activeElement;
			// Focus a mouse click left on something in this demo is nobody's:
			// the pointer has gone (or the script wouldn't be playing).
			const stale =
				!!active && !!rootRef.current?.contains(active) && !active.matches(':focus-visible');
			if (active && active !== document.body && !stale) return false;
			scripting.current = true;
			return true;
		},
		giveBack() {
			if (!scripting.current) return;
			const active = document.activeElement;
			// Only what the script focused: inside the demo, or a menu it opened.
			if (
				active instanceof HTMLElement &&
				(rootRef.current?.contains(active) || active.closest('[role=menu]'))
			)
				active.blur();
			scripting.current = false;
		},
	};
}

/** Sets a field's text as typing does: through the native setter, then
 *  the input event the field listens for. */
export function setFieldValue(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
	const proto =
		field instanceof HTMLTextAreaElement
			? HTMLTextAreaElement.prototype
			: HTMLInputElement.prototype;
	Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, value);
	field.dispatchEvent(new Event('input', { bubbles: true }));
}

/** The steps that retype a field from `from` to `to`, a key at a time:
 *  back to what the two share, then forward. Each step sets the whole
 *  text, so a pass picked up midway still ends on `to`. The last step
 *  holds `holdMs` on the result. */
export function retypeSteps(
	field: () => HTMLInputElement | HTMLTextAreaElement | null | undefined,
	from: string,
	to: string,
	holdMs: number,
): Step[] {
	let shared = 0;
	while (shared < from.length && shared < to.length && from[shared] === to[shared]) shared++;
	const texts: Array<{ text: string; ms: number }> = [];
	for (let n = from.length - 1; n >= shared; n--) texts.push({ text: from.slice(0, n), ms: 45 });
	for (let n = shared + 1; n <= to.length; n++) texts.push({ text: to.slice(0, n), ms: 80 });
	return texts.map(({ text, ms }, i) => ({
		ms: i === texts.length - 1 ? holdMs : ms,
		run: () => {
			const el = field();
			if (el) setFieldValue(el, text);
		},
	}));
}

/** Keeps a demo as tall as it has ever been, so one that grows and
 *  shrinks as it plays (a row opening, text wrapping onto more lines)
 *  doesn't move the page under whoever is reading below it. */
export function useHoldHeight(ref: RootRef) {
	$effect(() => {
		const box = ref.current;
		if (!box) return;
		// Its own height only ever grows: the min-height set here holds it.
		let tallest = 0;
		const observer = new ResizeObserver(() => {
			const h = Math.ceil(box.getBoundingClientRect().height);
			if (h <= tallest) return;
			tallest = h;
			box.style.minHeight = `${h}px`;
		});
		observer.observe(box);
		// A window of another width lays the demo out afresh: what was its
		// tallest no longer is, and it starts over.
		let width = window.innerWidth;
		const onResize = () => {
			if (window.innerWidth === width) return;
			width = window.innerWidth;
			tallest = 0;
			box.style.minHeight = '';
		};
		window.addEventListener('resize', onResize);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', onResize);
		};
	});
}
