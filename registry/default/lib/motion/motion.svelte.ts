// Svelte-only, no upstream file: the adapter between upstream's `motion/react` usage and the
// vanilla `motion` engine. See .upstream/PORTING.md, "Motion".
//
//   <motion.div initial={...} animate={...} transition={...}>
//     → <div {@attach motion(() => ({ initial: ..., animate: ..., transition: ... }))}>
//   exit={...} inside <AnimatePresence>
//     → out:presence={{ exit: ..., transition: ... }} on an element that leaves on its own
//       (an `{#if}` branch, a keyed `{#each}` row)
//   useReducedMotion() → useReducedMotion()(), or `$derived.by(useReducedMotion())`
//
// The same engine and the same spring tokens as upstream, so the curves match.
import {
	animate,
	buildTransform,
	getValueAsType,
	numberValueTypes,
	transformProps,
	type AnimationOptions,
	type DOMKeyframesDefinition,
} from 'motion';
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { prefersReducedMotion } from 'svelte/motion';
import type { TransitionConfig } from 'svelte/transition';

/** A target, optionally carrying its own transition, as `motion/react` accepts it. */
export type MotionTarget = DOMKeyframesDefinition & { transition?: AnimationOptions };

export interface MotionProps {
	/** Values set before the first frame. `false` starts at `animate` with no entrance. */
	initial?: MotionTarget | false;
	/** Values to animate to. A change starts a new animation from wherever the element is. */
	animate?: MotionTarget;
	transition?: AnimationOptions;
	/** Called when an animation started by a change of `animate` finishes. */
	onAnimationComplete?: () => void;
}

// A target that can't be serialized (one holding a MotionValue, say) has no key, so it always
// animates.
function targetKey(target: ReturnType<typeof split>) {
	try {
		return JSON.stringify(target);
	} catch {
		return undefined;
	}
}

function split(target: MotionTarget, fallback?: AnimationOptions) {
	const { transition, ...values } = target;
	return { values: values as DOMKeyframesDefinition, transition: transition ?? fallback };
}

/**
 * The `motion.*` element as an attachment. `props` is read inside an effect, so the animation
 * re-targets when anything it reads changes, as a `motion.div` does when its props change.
 */
export function motion(props: () => MotionProps): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		let controls: ReturnType<typeof animate> | undefined;
		let mounted = false;
		let lastTarget: string | undefined;
		let onComplete: (() => void) | undefined;

		$effect(() => {
			const { initial, animate: target, transition, onAnimationComplete } = props();
			onComplete = onAnimationComplete;
			untrack(() => {
				let values = target ? split(target, transition) : undefined;
				// Svelte: the effect re-runs when anything `props` reads changes, such as a new
				// `onAnimationComplete`. Like motion/react, which animates only the values that
				// changed, an unchanged target leaves the running animation alone.
				const key = values ? targetKey(values) : undefined;
				if (mounted && key !== undefined && key === lastTarget) return;
				lastTarget = key;
				if (!mounted) {
					mounted = true;
					if (initial === false) {
						if (values) applyInstant(node, values.values as Record<string, unknown>, 'last');
						return;
					}
					if (initial) {
						// `initial` is the first keyframe of the entrance, as in motion/react. It is
						// also written to the element now, so the frame before motion starts shows it.
						const from = split(initial).values as Record<string, unknown>;
						applyInstant(node, from);
						if (values) {
							const to = values.values as Record<string, unknown>;
							const keyframes: Record<string, unknown> = { ...to };
							for (const key of Object.keys(to)) {
								if (key in from && !Array.isArray(to[key])) keyframes[key] = [from[key], to[key]];
							}
							values = { ...values, values: keyframes as DOMKeyframesDefinition };
						}
					}
				}
				if (!values) return;
				controls?.stop();
				controls = animate(node, values.values, values.transition);
				void controls.then(() => onComplete?.());
			});
		});

		return () => controls?.stop();
	};
}

function cssName(key: string) {
	return key.startsWith('--') ? key : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

// Motion's `originX`, `originY` and `originZ` are parts of one `transform-origin`.
const originProps = ['originX', 'originY', 'originZ'] as const;
const isOrigin = (key: string): key is (typeof originProps)[number] =>
	(originProps as readonly string[]).includes(key);

/** The inline property a Motion key writes. */
function styleName(key: string) {
	if (transformProps.has(key)) return 'transform';
	if (isOrigin(key)) return 'transform-origin';
	return cssName(key);
}

/** Writes resolved values straight to the element's style, for the frame before motion runs. */
function applyInstant(
	node: HTMLElement | SVGElement,
	values: Record<string, unknown>,
	// `initial` is where an entrance starts, so its first keyframe; an `animate` target applied
	// without an entrance (`initial: false`) is where it ends, so its last.
	keyframe: 'first' | 'last' = 'first',
) {
	const style = node.style;
	const transform: Record<string, string | number> = {};
	const origin: Partial<Record<(typeof originProps)[number], string>> = {};
	for (const [key, raw] of Object.entries(values)) {
		const value = Array.isArray(raw) ? (keyframe === 'last' ? raw.at(-1) : raw[0]) : raw;
		if (typeof value !== 'string' && typeof value !== 'number') continue;
		if (transformProps.has(key)) {
			transform[key] = value;
		} else if (isOrigin(key)) {
			origin[key] = String(getValueAsType(value, numberValueTypes[key]));
		} else {
			// Motion's own value types: `px` on lengths, `deg` on angles, nothing on the rest.
			style.setProperty(cssName(key), String(getValueAsType(value, numberValueTypes[key])));
		}
	}
	// Motion's own serializer, so every transform it supports comes out in its order and units.
	if (Object.keys(transform).length) style.transform = buildTransform(transform, {});
	// Motion's defaults for the parts not given.
	if (Object.keys(origin).length) {
		style.transformOrigin = `${origin.originX ?? '50%'} ${origin.originY ?? '50%'} ${origin.originZ ?? '0px'}`;
	}
}

export interface PresenceProps {
	/** The exit target, as `exit` on a `motion.*` element. */
	exit: MotionTarget;
	/** The element's transition, used when `exit` carries none. */
	transition?: AnimationOptions;
	/** Called once the exit has finished, as AnimatePresence's `onExitComplete`. */
	onExitComplete?: () => void;
}

/**
 * `exit` as a Svelte `out:` transition. Svelte keeps the element in the DOM for the returned
 * duration while motion runs the exit. Upstream's exits are plain tweens with a fixed duration
 * (springs.ts), so the duration is known up front.
 */
export function presence(
	node: Element,
	{ exit, transition, onExitComplete }: PresenceProps,
): TransitionConfig {
	const { values, transition: exitTransition } = split(exit, transition);
	const options = exitTransition ?? {};
	const delay = typeof options.delay === 'number' ? options.delay : 0;
	const seconds = (options.duration ?? 0.3) + delay;
	// The exit follows Svelte's progress instead of running on its own: Svelte runs an outro from
	// t = 1 to t = 0, and when the branch comes back before the end it stops ticking and sets
	// t = 1 again. A free-running exit would carry on to its end there, leaving the element hidden
	// and calling `onExitComplete` for an element that stayed.
	// The inline properties the exit writes, as they were. Putting back only these keeps style
	// changes made while the element was leaving.
	const inline = (node as HTMLElement | SVGElement).style;
	const hadStyle = node.hasAttribute('style');
	const saved = Array.from(
		new Set(Object.keys(values).map(styleName)),
		(name) => [name, inline.getPropertyValue(name), inline.getPropertyPriority(name)] as const,
	);
	const controls = animate(node, values, options);
	controls.pause();
	let settled = false;
	let pending: number | undefined;
	const restore = () => {
		settled = true;
		controls.cancel();
		for (const [name, value, priority] of saved) {
			if (value) inline.setProperty(name, value, priority);
			else inline.removeProperty(name);
		}
		if (!hadStyle && inline.length === 0) node.removeAttribute('style');
	};
	return {
		duration: Math.round(seconds * 1000),
		tick(t) {
			if (pending !== undefined) {
				cancelAnimationFrame(pending);
				pending = undefined;
			}
			if (settled) return;
			controls.time = (1 - t) * seconds;
			if (t === 0) {
				settled = true;
				controls.stop();
				onExitComplete?.();
			} else if (t === 1) {
				// t = 1 is also the outro's first frame. Only a reversed outro is followed by no
				// further tick, so wait two frames before putting the element back.
				pending = requestAnimationFrame(() => {
					pending = requestAnimationFrame(restore);
				});
			}
		},
	};
}

export interface PresenceEntry<K> {
	key: K;
	/** False while the child runs its exit. Animate it to its `exit` target and call `done(key)`
	 *  when that finishes. */
	present: boolean;
}

/**
 * AnimatePresence over one keyed child that swaps (`<AnimatePresence>{show && <motion.div
 * key={session} exit={...} />}</AnimatePresence>`). A leaving child keeps its place in the DOM and
 * the entering one goes after it, as AnimatePresence orders them. Svelte's keyed `{#each}` with an
 * `out:` transition inserts the entering child before the leaving one instead, which changes which
 * paints on top. A child whose key comes back while it is leaving is kept and animates back, as in
 * AnimatePresence.
 *
 *   const items = presenceList(() => (rect ? session : null));
 *   {#each items.entries as entry (entry.key)}
 *     <div {@attach motion(() => entry.present ? { animate } : { animate: exit,
 *       onAnimationComplete: () => items.done(entry.key) })}>
 *   {/each}
 */
export function presenceList<K>(current: () => K | null): {
	readonly entries: PresenceEntry<K>[];
	done(key: K): void;
} {
	let version = $state(0);
	let order: K[] = [];
	const exited = new Set<K>();
	// The same entry object while its state holds, so a leaving child's effects do not re-run (and
	// restart its exit) every time the current key's surroundings change.
	const cache = new Map<K, PresenceEntry<K>>();

	const entries = $derived.by(() => {
		void version;
		const key = current();
		order = order.filter((k) => {
			if (k === key || !exited.has(k)) return true;
			exited.delete(k);
			cache.delete(k);
			return false;
		});
		if (key !== null && !order.includes(key)) {
			exited.delete(key);
			order = [...order, key];
		}
		return order.map((k) => {
			const present = k === key;
			let entry = cache.get(k);
			if (entry?.present !== present) cache.set(k, (entry = { key: k, present }));
			return entry!;
		});
	});

	return {
		get entries() {
			return entries;
		},
		done(key) {
			if (key === untrack(current)) return;
			exited.add(key);
			version++;
		},
	};
}

/** `useReducedMotion` from motion/react, as a getter over Svelte's own media query. */
export function useReducedMotion(): () => boolean {
	return () => prefersReducedMotion.current;
}
