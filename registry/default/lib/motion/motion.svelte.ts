// Svelte-only, no upstream file: the adapter between upstream's `motion/react` usage and the
// vanilla `motion` engine. See .upstream/PORTING.md, "Motion".
//
//   <motion.div initial={...} animate={...} transition={...}>
//     → <div {@attach motion(() => ({ initial: ..., animate: ..., transition: ... }))}>
//   exit={...} inside <AnimatePresence>
//     → out:presence={{ exit: ..., transition: ... }} on an element that leaves on its own
//       (an `{#if}` branch, a keyed `{#each}` row)
//   useReducedMotion() → useReducedMotion()(), or `$derived.by(useReducedMotion())`
//   layout="position" → {@attach layoutPosition(() => ({ transition: ... }))}
//   <AnimatePresence mode="popLayout"> → out:presence={{ exit, transition, pop: true }}
//   <AnimatePresence initial={false}> → const group = presenceGroup(); {@attach group.attach} on
//     the element holding the children, and `initial: group.initial({...})` on each child
//   <MotionConfig reducedMotion="user"> → <MotionConfig reducedMotion="user"> (motion-config.svelte)
//
// The same engine and the same spring tokens as upstream, so the curves match.
import {
	animate,
	buildTransform,
	cancelFrame,
	frame,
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
	/**
	 * Called every frame while an animation runs, and once as it ends, with the live value of
	 * every key the element has animated. Read from the computed style after Motion's render step, because a
	 * value Motion hands to the compositor (opacity) never passes through JavaScript.
	 */
	onUpdate?: (latest: Record<string, number>) => void;
}

/** The live value of each key, as the element shows it now. */
function readLatest(node: Element, keys: string[]) {
	const style = getComputedStyle(node);
	const latest: Record<string, number> = {};
	let matrix: DOMMatrixReadOnly | undefined;
	for (const key of keys) {
		if (key === 'x' || key === 'y') {
			matrix ??= new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
			latest[key] = key === 'x' ? matrix.m41 : matrix.m42;
		} else if (!transformProps.has(key) && !isOrigin(key)) {
			const value = Number.parseFloat(style.getPropertyValue(cssName(key)));
			if (!Number.isNaN(value)) latest[key] = value;
		}
	}
	return latest;
}

/**
 * MotionConfig's `reducedMotion`, as the innermost mounted `<MotionConfig>` set it. Svelte reads
 * context only while a component initialises, and an attachment runs later, so the setting is
 * page-wide rather than scoped to the subtree (see DIVERGENCES.md).
 */
let configStack: { readonly reducedMotion: ReducedMotionConfig }[] = [];

export type ReducedMotionConfig = 'user' | 'always' | 'never';

/** Registers a MotionConfig setting while its component is mounted. Returns the cleanup. */
export function pushMotionConfig(config: {
	readonly reducedMotion: ReducedMotionConfig;
}): () => void {
	configStack = [...configStack, config];
	return () => {
		configStack = configStack.filter((entry) => entry !== config);
	};
}

/**
 * Whether transform animations are dropped, as motion/react drops them under
 * `MotionConfig reducedMotion`: transforms jump to their target, other values still animate.
 */
function shouldReduceMotion(): boolean {
	const setting = configStack.at(-1)?.reducedMotion ?? 'never';
	return setting === 'always' || (setting === 'user' && prefersReducedMotion.current);
}

/** Splits transform values out of a target, so they can be applied instantly. */
function withoutTransforms(values: DOMKeyframesDefinition) {
	const rest: Record<string, unknown> = {};
	const transforms: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(values)) {
		if (transformProps.has(key)) {
			transforms[key] = Array.isArray(value) ? value[value.length - 1] : value;
		} else {
			rest[key] = value;
		}
	}
	return { rest: rest as DOMKeyframesDefinition, transforms };
}

/** `animate`, with transforms applied instantly while reduced motion is on. */
function animateValues(
	node: Element,
	values: DOMKeyframesDefinition,
	options: AnimationOptions | undefined,
) {
	if (shouldReduceMotion() && (node instanceof HTMLElement || node instanceof SVGElement)) {
		const { rest, transforms } = withoutTransforms(values);
		if (Object.keys(transforms).length) applyInstant(node, transforms);
		return animate(node, rest, options);
	}
	return animate(node, values, options);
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

// One key's target, to compare with the last one; undefined when it can't be serialized.
function valueKey(value: unknown) {
	try {
		return JSON.stringify(value);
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
		// Each key's running animation. Keys animate one call each, so re-targeting one key
		// stops only that key's animation and leaves the others running.
		const running = new Map<string, ReturnType<typeof animate>>();
		let mounted = false;
		let lastTarget: string | undefined;
		// Each key's last target, so a re-target animates only the keys that changed and the
		// others keep running, as motion/react does (an opacity fade carries on while a
		// position that snaps every frame re-targets around it).
		const lastValues = new Map<string, string | undefined>();
		let onComplete: (() => void) | undefined;
		// The latest re-target that started animations. Only its completion calls
		// `onAnimationComplete`: an earlier one whose keys were left running finishes on its own,
		// but it no longer describes where the element is headed (a highlight's move landing
		// mid-exit must not report the exit as done).
		let generation = 0;
		let onUpdate: MotionProps['onUpdate'];
		// Every key this element has animated: motion/react's `onUpdate` gets all of the element's
		// latest values, not only the ones the running animation moves (an exit that fades
		// still reports where the element stands).
		const seen = new Set<string>();
		// The running animation's per-frame read, while `onUpdate` is set.
		let unwatch: (() => void) | undefined;
		const watch = (keys: string[]) => {
			unwatch?.();
			const stop = () => cancelFrame(read);
			// The frame after the last animation settles reports where everything landed.
			const read = () => {
				onUpdate?.(readLatest(node, keys));
				if (running.size || unwatch !== stop) return;
				stop();
				unwatch = undefined;
			};
			frame.postRender(read, true);
			unwatch = stop;
		};

		$effect(() => {
			const {
				initial,
				animate: target,
				transition,
				onAnimationComplete,
				onUpdate: update,
			} = props();
			onComplete = onAnimationComplete;
			onUpdate = update;
			untrack(() => {
				let values = target ? split(target, transition) : undefined;
				if (initial) for (const key of Object.keys(split(initial).values)) seen.add(key);
				if (values) for (const key of Object.keys(values.values)) seen.add(key);
				// Svelte: the effect re-runs when anything `props` reads changes, such as a new
				// `onAnimationComplete`. Like motion/react, which animates only the values that
				// changed, an unchanged target leaves the running animation alone.
				const key = values ? targetKey(values) : undefined;
				if (mounted && key !== undefined && key === lastTarget) return;
				lastTarget = key;
				let changed: Record<string, unknown> = {};
				if (values) {
					for (const [name, value] of Object.entries(values.values)) {
						const json = valueKey(value);
						if (json === undefined || lastValues.get(name) !== json) changed[name] = value;
						lastValues.set(name, json);
					}
				}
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
							changed = keyframes;
						}
					}
				}
				const keys = Object.keys(changed);
				if (!values || !keys.length) return;
				// Reduced motion jumps transforms to their target. They share one `transform`, so all
				// of the target's transforms are written together whenever one of them changes.
				let animated = keys;
				if (shouldReduceMotion()) {
					animated = keys.filter((name) => !transformProps.has(name));
					if (animated.length < keys.length) {
						const transforms = Object.entries(values.values as Record<string, unknown>).filter(
							([name]) => transformProps.has(name),
						);
						applyInstant(node, Object.fromEntries(transforms), 'last');
					}
				}
				// A key whose target is unchanged keeps its running animation. A changed key's
				// earlier animation stops, and the re-target it belonged to never completes.
				const current = ++generation;
				const started = animated.map((name) => {
					running.get(name)?.stop();
					const controls = animateValues(
						node,
						{ [name]: changed[name] } as DOMKeyframesDefinition,
						values.transition,
					);
					running.set(name, controls);
					void controls.then(() => {
						if (running.get(name) === controls) running.delete(name);
					});
					return controls;
				});
				void Promise.all(started).then(() => {
					if (current === generation) onComplete?.();
				});
				if (onUpdate) watch([...seen]);
				else unwatch?.();
			});
		});

		return () => {
			unwatch?.();
			for (const controls of running.values()) controls.stop();
			running.clear();
		};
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
	/**
	 * AnimatePresence's `mode="popLayout"`: the leaving element is taken out of flow (absolutely
	 * positioned where it was, against its offset parent) as its exit starts, so its siblings move
	 * to their new places while it fades instead of after. The parent should be positioned.
	 */
	pop?: boolean;
}

/**
 * `exit` as a Svelte `out:` transition. Svelte keeps the element in the DOM for the returned
 * duration while motion runs the exit. Upstream's exits are plain tweens with a fixed duration
 * (springs.ts), so the duration is known up front.
 */
export function presence(
	node: Element,
	{ exit, transition, onExitComplete, pop }: PresenceProps,
): TransitionConfig {
	const { values, transition: exitTransition } = split(exit, transition);
	// The inline properties the exit and `pop` write, as they were. Putting back only these keeps
	// style changes made while the element was leaving.
	const inline = (node as HTMLElement | SVGElement).style;
	const hadStyle = node.hasAttribute('style');
	const touched = new Set<string>(pop ? ['position', 'top', 'left', 'width', 'height'] : []);
	for (const key of Object.keys(values)) {
		touched.add(styleName(key));
	}
	const saved = Array.from(
		touched,
		(name) => [name, inline.getPropertyValue(name), inline.getPropertyPriority(name)] as const,
	);
	if (pop && node instanceof HTMLElement) {
		popOut(node);
		// Its siblings have moved into the place it left: tell their `layoutPosition`, which
		// would otherwise see the move only once the element is gone.
		node.parentElement?.dispatchEvent(new CustomEvent(POP_EVENT));
	}
	const options = exitTransition ?? {};
	const delay = typeof options.delay === 'number' ? options.delay : 0;
	const seconds = (options.duration ?? 0.3) + delay;
	// The exit follows Svelte's progress instead of running on its own: Svelte runs an outro from
	// t = 1 to t = 0, and when the branch comes back before the end it stops ticking and sets
	// t = 1 again. A free-running exit would carry on to its end there, leaving the element hidden
	// and calling `onExitComplete` for an element that stayed. Putting it back also undoes `pop`.
	// Reduced motion applies transforms at once, as animateValues does for every animation.
	const controls = animateValues(node, values, options);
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

/** Sent to the parent of an element `pop` takes out of flow. */
const POP_EVENT = 'motion:pop';

/**
 * Pins an element where it is, out of flow, as motion's PopChild does for `popLayout`: its
 * computed size, unrounded (`offsetWidth` would shrink a 71.19px chip to 71px as it pops), and
 * its offset position.
 */
function popOut(node: HTMLElement) {
	const { offsetTop: top, offsetLeft: left } = node;
	const computed = getComputedStyle(node);
	const width = parseFloat(computed.width);
	const height = parseFloat(computed.height);
	node.style.position = 'absolute';
	node.style.top = `${top}px`;
	node.style.left = `${left}px`;
	node.style.width = `${width}px`;
	node.style.height = `${height}px`;
}

/**
 * AnimatePresence's `initial={false}`: children that are present when the group mounts show their
 * `animate` values at once; children that enter later play their `initial`. Attach `attach` to the
 * element that holds the children (a remount of that element starts a new group), and pass each
 * child's entrance through `initial`.
 *
 *   const group = presenceGroup();
 *   <div {@attach group.attach}>
 *     {#if show}<div {@attach motion(() => ({ initial: group.initial({ opacity: 0 }), ... }))}
 *       out:presence={...}>{/if}
 *   </div>
 */
export function presenceGroup(): {
	attach: Attachment;
	initial: (target: MotionTarget) => MotionTarget | false;
} {
	let ready = false;
	return {
		attach() {
			// Children mounting with the group read `initial` in effects of this same flush, before
			// the microtask.
			ready = false;
			let live = true;
			queueMicrotask(() => {
				if (live) ready = true;
			});
			return () => {
				live = false;
				ready = false;
			};
		},
		initial: (target) => (ready ? target : false),
	};
}

export interface LayoutProps {
	/** The transition for the slide, as a `motion.*` element's `transition`. */
	transition?: AnimationOptions;
}

/**
 * `layout="position"` on a `motion.*` element: when the element's place on the page changes
 * (a sibling enters or leaves, its parent resizes), it jumps there and slides in from where it
 * was, with a transform. Its size is never animated. Motion measures before and after every React
 * commit; here the parent's child list and size are observed, which is where an enter, exit or
 * reflow next to the element shows, and a sibling that `presence` pops out of flow. A move that neither touches the parent's children nor its size
 * (an ancestor's sibling changing) is not animated.
 */
export function layoutPosition(
	props: () => LayoutProps = () => ({}),
): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		const parent = node.parentElement;
		if (!parent) return;
		let controls: ReturnType<typeof animate> | undefined;
		let last = measureLayout(node);

		const check = () => {
			if (!node.isConnected) return;
			const next = measureLayout(node);
			const dx = last.x - next.x;
			const dy = last.y - next.y;
			last = next;
			if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
			// Reduced motion drops layout animations: the element is already at its new place.
			if (shouldReduceMotion()) return;
			// Start where the element is drawn now: its old place plus any slide still running.
			const current = currentTranslate(node);
			const from = { x: dx + current.x, y: dy + current.y };
			const { transition } = untrack(props);
			controls?.stop();
			// Motion writes its first frame on the next animation frame; the browser paints before
			// that, so put the element back where it was now, as motion/react's projection does in a
			// layout effect. Any other transform (a scale running) is kept.
			setTranslate(node, from);
			controls = animate(node, { x: [from.x, 0], y: [from.y, 0] }, transition);
		};
		// A scroll or window resize moves the element without a layout change: re-base only.
		const rebase = () => {
			if (node.isConnected) last = measureLayout(node);
		};

		const mutations = new MutationObserver(check);
		mutations.observe(parent, { childList: true });
		// A sibling leaving with `pop` moves out of flow before it leaves the child list.
		parent.addEventListener(POP_EVENT, check);
		const resize = new ResizeObserver(check);
		resize.observe(parent);
		const win = node.ownerDocument.defaultView;
		win?.addEventListener('scroll', rebase, { capture: true, passive: true });
		win?.addEventListener('resize', rebase);

		return () => {
			mutations.disconnect();
			parent.removeEventListener(POP_EVENT, check);
			resize.disconnect();
			win?.removeEventListener('scroll', rebase, { capture: true });
			win?.removeEventListener('resize', rebase);
			controls?.stop();
		};
	};
}

/** Replaces the translate part of the element's transform, keeping the rest. */
function setTranslate(node: HTMLElement | SVGElement, { x, y }: { x: number; y: number }) {
	const win = node.ownerDocument.defaultView;
	const transform = win?.getComputedStyle(node).transform;
	if (typeof DOMMatrix === 'undefined') return;
	const matrix = new DOMMatrix(!transform || transform === 'none' ? undefined : transform);
	matrix.m41 = x;
	matrix.m42 = y;
	node.style.transform = matrix.toString();
}

/** The translate part of the element's current transform, from its computed matrix. */
function currentTranslate(node: Element) {
	const win = node.ownerDocument.defaultView;
	const transform = win?.getComputedStyle(node).transform;
	if (!transform || transform === 'none' || typeof DOMMatrixReadOnly === 'undefined') {
		return { x: 0, y: 0 };
	}
	const matrix = new DOMMatrixReadOnly(transform);
	return { x: matrix.m41, y: matrix.m42 };
}

/** The element's centre without its transform: its layout position. A scale about the centre
 *  (the default origin) leaves the centre where it is. */
function measureLayout(node: Element) {
	const rect = node.getBoundingClientRect();
	const translate = currentTranslate(node);
	return {
		x: rect.left + rect.width / 2 - translate.x,
		y: rect.top + rect.height / 2 - translate.y,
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
