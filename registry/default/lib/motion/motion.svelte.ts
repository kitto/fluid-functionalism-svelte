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
//   useAnimationControls() → animationControls(): {@attach controls.attach}, controls.set/start
//   layoutId="x" → {@attach layoutId(() => ({ id: 'x', transition }))}; `layout` on a child that
//     must keep its size while the parent morphs → {@attach layoutCorrect}
//   <Reorder.Group values onReorder> + <Reorder.Item value> → reorderGroup(() => ({ values,
//     onReorder })): {@attach reorder.attach} on the group, {@attach reorder.item(() => ({ value }))}
//     on each item
//
// The same engine and the same spring tokens as upstream, so the curves match.
import {
	animate,
	buildTransform,
	cancelFrame,
	circOut,
	frame,
	getValueAsType,
	numberValueTypes,
	transformProps,
	type AnimationOptions,
	type DOMKeyframesDefinition,
	type ValueAnimationTransition,
} from 'motion';
import { untrack } from 'svelte';
import { on } from 'svelte/events';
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

const pathProps = new Set(['pathLength', 'pathOffset', 'pathSpacing']);

/**
 * Resolves a target to the inline properties Motion writes for it: `px` on lengths, `deg` on
 * angles, transforms in one `transform` and origins in one `transform-origin`.
 */
function resolveStyles(
	values: Record<string, unknown>,
	// `initial` is where an entrance starts, so its first keyframe; an `animate` target applied
	// without an entrance (`initial: false`) is where it ends, so its last.
	keyframe: 'first' | 'last' = 'first',
) {
	const styles: [string, string][] = [];
	const transform: Record<string, string | number> = {};
	const origin: Partial<Record<(typeof originProps)[number], string>> = {};
	for (const [key, raw] of Object.entries(values)) {
		const value = Array.isArray(raw) ? (keyframe === 'last' ? raw.at(-1) : raw[0]) : raw;
		if (typeof value !== 'string' && typeof value !== 'number') continue;
		// SVG path drawing is written as attributes, not styles; the animation sets them.
		if (pathProps.has(key)) continue;
		if (transformProps.has(key)) {
			transform[key] = value;
		} else if (isOrigin(key)) {
			origin[key] = String(getValueAsType(value, numberValueTypes[key]));
		} else {
			// Motion's own value types: `px` on lengths, `deg` on angles, nothing on the rest.
			styles.push([cssName(key), String(getValueAsType(value, numberValueTypes[key]))]);
		}
	}
	// Motion's own serializer, so every transform it supports comes out in its order and units.
	if (Object.keys(transform).length) styles.push(['transform', buildTransform(transform, {})]);
	// Motion's defaults for the parts not given.
	if (Object.keys(origin).length) {
		styles.push([
			'transform-origin',
			`${origin.originX ?? '50%'} ${origin.originY ?? '50%'} ${origin.originZ ?? '0px'}`,
		]);
	}
	return styles;
}

/** Writes resolved values straight to the element's style, for the frame before motion runs. */
function applyInstant(
	node: HTMLElement | SVGElement,
	values: Record<string, unknown>,
	keyframe: 'first' | 'last' = 'first',
) {
	for (const [name, value] of resolveStyles(values, keyframe)) node.style.setProperty(name, value);
}

/**
 * The inline style a `motion.*` element is server-rendered with: its `initial` values, or its
 * `animate` values under `initial: false` (and in an AnimatePresence group mounting with
 * `initial={false}`), as motion/react writes them into the HTML. Without it the server draws the
 * element as its classes alone have it, and the first paint snaps when the attachment runs.
 *
 *   const panel = () => ({ initial: false, animate: { width: open ? '16rem' : 0 } });
 *   <div style={motionStyle(panel)} {@attach motion(panel)}>
 *
 * `props` is read once, untracked, so the attribute never changes after the element is created
 * and never writes over a value motion is animating. Other inline styles go in `style:`
 * directives, which Svelte sets one property at a time, or in a fixed `extra`. A caller's `style`
 * prop goes in `extra` as a getter, also read once, with `{@attach inlineStyle(() => style)}` to apply its later
 * changes; an element that spreads props takes the result from a `const` made once, since a
 * spread computes its attributes again whenever one of them changes.
 */
export function motionStyle(
	props: () => MotionProps,
	extra?: string | null | (() => string | null | undefined),
): string | undefined {
	const { initial, animate: target } = untrack(props);
	const first =
		initial === false
			? target && resolveStyles(split(target).values as Record<string, unknown>, 'last')
			: initial && resolveStyles(split(initial).values as Record<string, unknown>);
	const own = first?.map(([name, value]) => `${name}: ${value}`).join('; ');
	const more = typeof extra === 'function' ? untrack(extra) : extra;
	return [own, more].filter(Boolean).join('; ') || undefined;
}

/** A style string's declarations, by property name. */
function declarations(style: string | null | undefined) {
	const out = new Map<string, string>();
	if (!style) return out;
	let depth = 0;
	let quote = '';
	let start = 0;
	const take = (end: number) => {
		const part = style.slice(start, end);
		const colon = part.indexOf(':');
		if (colon > 0) out.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim());
		start = end + 1;
	};
	for (let i = 0; i < style.length; i++) {
		const c = style[i];
		if (quote) {
			if (c === quote) quote = '';
		} else if (c === '"' || c === "'") quote = c;
		else if (c === '(') depth++;
		else if (c === ')') depth--;
		else if (c === ';' && depth === 0) take(i);
	}
	take(style.length);
	return out;
}

/**
 * Applies later changes of a caller's `style` string one declaration at a time, beside a style
 * attribute that `motionStyle` wrote once (a new attribute would rewrite what motion animates).
 */
export function inlineStyle(
	style: () => string | null | undefined,
): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		let prev = declarations(untrack(style));
		$effect(() => {
			const next = declarations(style());
			untrack(() => {
				for (const name of prev.keys()) if (!next.has(name)) node.style.removeProperty(name);
				for (const [name, value] of next) {
					if (prev.get(name) === value) continue;
					const important = /\s*!important$/i;
					node.style.setProperty(
						name,
						value.replace(important, ''),
						important.test(value) ? 'important' : '',
					);
				}
				prev = next;
			});
		});
	};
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
	// Svelte makes an element inert as its outro starts; AnimatePresence leaves an exiting element
	// as live as it was. Inert, it drops out of hit-testing at once, so the hover it showed (a
	// chip's ✕ tint) fades with nothing having moved. An exit that wants it off says so with
	// `pointerEvents: 'none'`, as upstream's do.
	if (node instanceof HTMLElement) node.inert = false;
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
		// Taking the element out of flow moves its siblings without touching the parent's child
		// list or size, so tell their layout slides to measure again.
		if (node.parentElement) relayout(node.parentElement);
	}
	const options = exitTransition ?? {};
	const delay = typeof options.delay === 'number' ? options.delay : 0;
	const seconds = (options.duration ?? 0.3) + delay;
	// The exit runs on its own from here, as motion/react starts it in the commit that removes the
	// element: Svelte's own clock starts the outro a frame or two later (a microtask, then a
	// zero-length placeholder animation that finishes on a later frame, then its first tick), and
	// following it held every exit back that long. Svelte's ticks only say how the outro ends:
	// t = 0 is the end, and t = 1 after the outro has moved is the branch coming back before the
	// end (Svelte stops ticking and sets t = 1 again), where the element is put back as it was,
	// which also undoes `pop`.
	// Reduced motion applies transforms at once, as animateValues does for every animation.
	let controls = animateValues(node, values, options);
	// A newer element with the same layoutId took this one over: the morph moves and sizes it, so
	// its exit keeps only what isn't a transform (its fade), as motion/react's follower does.
	let followed = false;
	const follow = () => {
		if (followed || settled || !layoutFollowers.has(node)) return;
		followed = true;
		const time = controls.time;
		controls.cancel();
		controls = animate(node, withoutTransforms(values).rest, options);
		controls.time = time;
	};
	// The follower mounts in the same update, its attachment in this flush's effects.
	queueMicrotask(follow);
	let settled = false;
	let moved = false;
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
			follow();
			if (t === 0) {
				settled = true;
				controls.time = seconds;
				controls.stop();
				onExitComplete?.();
			} else if (t === 1 && moved) {
				restore();
			} else if (t === 1) {
				// t = 1 is also the outro's first frame. Only a reversed outro is followed by no
				// further tick, so wait two frames before putting the element back.
				pending = requestAnimationFrame(() => {
					pending = requestAnimationFrame(restore);
				});
			} else {
				moved = true;
			}
		},
	};
}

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
 * reflow next to the element shows. A move that neither touches the parent's children nor its size
 * (an ancestor's sibling changing) is not animated.
 */
export function layoutPosition(
	props: () => LayoutProps = () => ({}),
): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		const parent = node.parentElement;
		if (!parent) return;
		let controls: ReturnType<typeof animate> | undefined;
		// Svelte: the first place is read once the update that mounts the element is done, as
		// motion/react's projection measures after the commit: a parent restyled in that same
		// update (a region's first-frame height, PORTING.md, Motion) is not a move.
		let last: ReturnType<typeof measureLayout> | undefined;
		queueMicrotask(() => {
			if (!last && node.isConnected) last = measureLayout(node);
		});

		const check = () => {
			if (!node.isConnected) return;
			const next = measureLayout(node);
			if (!last) {
				last = next;
				return;
			}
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
		const resize = new ResizeObserver(check);
		resize.observe(parent);
		const unlisten = onRelayout(parent, check);
		const win = node.ownerDocument.defaultView;
		win?.addEventListener('scroll', rebase, { capture: true, passive: true });
		win?.addEventListener('resize', rebase);

		return () => {
			unlisten();
			mutations.disconnect();
			resize.disconnect();
			win?.removeEventListener('scroll', rebase, { capture: true });
			win?.removeEventListener('resize', rebase);
			controls?.stop();
		};
	};
}

// Layout slides by parent, for a change no observer sees: a `pop` exit taking a child out of
// flow restyles it without touching the parent's child list or size.
const relayoutChecks = new WeakMap<Element, Set<() => void>>();

function onRelayout(parent: Element, check: () => void) {
	let checks = relayoutChecks.get(parent);
	if (!checks) relayoutChecks.set(parent, (checks = new Set()));
	checks.add(check);
	return () => checks.delete(check);
}

function relayout(parent: Element) {
	for (const check of relayoutChecks.get(parent) ?? []) check();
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

export interface ReorderGroupProps<T> {
	/** The direction items are dragged in, as `Reorder.Group`'s `axis`. */
	axis?: 'x' | 'y';
	/** The items in their current order. Each item's attachment names one of them. */
	values: T[];
	/** Called with the new order when a drag moves an item past a neighbour's centre. */
	onReorder: (values: T[]) => void;
}

export interface ReorderItemProps<T> {
	/** The entry of `values` this element draws. */
	value: T;
	/** The slide's transition when the item moves because the order changed (its `layout`). */
	transition?: AnimationOptions;
	/** `dragListener`: false, and a press on the item itself no longer starts a drag (only `dragControls` does). */
	dragListener?: boolean;
	/** `dragControls`: start the drag from another element, such as a grip. */
	dragControls?: DragControls;
	/** `dragConstraints` with `dragElastic={0}`: the element the dragged item can't leave. */
	dragConstraints?: () => HTMLElement | null | undefined;
	/**
	 * The spring the item settles home on once released, in place of motion's drag inertia: an
	 * `onDragEnd` that runs `animate(y, 0, transition)` on a `dragMomentum={false}` item.
	 */
	release?: AnimationOptions;
	/** Called once a drag that moved the item ends. */
	onDragEnd?: () => void;
}

/** `useDragControls()` from motion/react: `start(e)` begins the drag of the item it's passed to. */
export interface DragControls {
	start(e: PointerEvent): void;
	/** @internal The item the controls drive. */
	_bind(start: ((e: PointerEvent) => void) | undefined): void;
}

/** `useDragControls()` from motion/react. Pass it to an item's `dragControls`. */
export function dragControls(): DragControls {
	let begin: ((e: PointerEvent) => void) | undefined;
	return {
		start: (e) => begin?.(e),
		_bind(start) {
			begin = start;
		},
	};
}

/**
 * `Reorder.Group` and `Reorder.Item` from motion/react. Attach `attach` to the group element and
 * `item(() => ({ value, transition }))` to each item, an element of a keyed `{#each}` over
 * `values`. Dragging an item past the centre of its neighbour calls `onReorder` with the two
 * swapped; the dragged item stays under the pointer and springs back into its slot on release
 * (motion/react's `dragSnapToOrigin`), and the others slide to their new places (`layout`).
 *
 *   const reorder = reorderGroup(() => ({ axis: 'y', values: items, onReorder }));
 *   <ul {@attach reorder.attach}>
 *     {#each items as item (item.id)}<li {@attach reorder.item(() => ({ value: item }))}>{/each}
 *   </ul>
 *
 * Motion measures before and after every React commit; here the group's child list is observed,
 * which is where a reorder, an enter or an exit shows. Auto-scroll near a scroll container's edge
 * is not ported.
 */
export function reorderGroup<T>(props: () => ReorderGroupProps<T>): {
	attach: Attachment<HTMLElement>;
	item: (itemProps: () => ReorderItemProps<T>) => Attachment<HTMLElement>;
} {
	const items = new Map<HTMLElement, () => T>();
	// Set by a reorder until the new order comes back, so one drag step reorders once.
	let reordering = false;
	$effect.pre(() => {
		void props().values;
		reordering = false;
	});

	/** The item's box along the axis, without the transform a drag or a slide puts on it. */
	function layoutBox(node: HTMLElement, axis: 'x' | 'y') {
		const rect = node.getBoundingClientRect();
		const t = currentTranslate(node)[axis];
		return axis === 'y'
			? { min: rect.top - t, max: rect.bottom - t }
			: { min: rect.left - t, max: rect.right - t };
	}

	// motion/react's checkReorder, for one axis.
	function updateOrder(value: T, offset: number, velocity: number) {
		if (reordering || !velocity) return;
		const { axis = 'y', values, onReorder } = untrack(props);
		const order = values.flatMap((v) => {
			for (const [node, read] of items) {
				if (read() === v) return [{ value: v, layout: layoutBox(node, axis) }];
			}
			return [];
		});
		const index = order.findIndex((entry) => entry.value === value);
		if (index === -1) return;
		const step = velocity > 0 ? 1 : -1;
		const next = order[index + step];
		if (!next) return;
		const item = order[index].layout;
		const center = (next.layout.min + next.layout.max) / 2;
		if ((step === 1 && item.max + offset > center) || (step === -1 && item.min + offset < center)) {
			const moved = [...order];
			const [entry] = moved.splice(index, 1);
			moved.splice(index + step, 0, entry);
			reordering = true;
			const newValues = [...values];
			const measured = order.map((entry) => values.indexOf(entry.value));
			moved.forEach((entry, i) => {
				newValues[measured[i]] = entry.value;
			});
			onReorder(newValues);
		}
	}

	return {
		attach(node) {
			// Browser scroll anchoring would move the page as items swap under a drag.
			node.style.overflowAnchor = 'none';
		},
		item: (itemProps) => (node) => {
			const parent = node.parentElement;
			if (!parent) return;
			const read = () => untrack(itemProps).value;
			items.set(node, read);
			const axis = () => untrack(props).axis ?? 'y';
			let controls: ReturnType<typeof animate> | undefined;
			let last = measureLayout(node);

			// The drag in progress: where the pointer went down, the translate the item had then,
			// and how far reorders have since moved its slot.
			let drag:
				| {
						pointerId: number;
						start: number;
						base: number;
						shift: number;
						active: boolean;
						lastPoint: number;
						lastTime: number;
						velocity: number;
						offset: number;
				  }
				| undefined;

			const place = (offset: number) => {
				setTranslate(node, axis() === 'y' ? { x: 0, y: offset } : { x: offset, y: 0 });
				// A dragged item paints over its neighbours, as motion/react raises it.
				node.style.zIndex = offset ? '1' : '';
			};

			// `layout`: an item whose slot moved slides there from where it was drawn. The dragged
			// item keeps its place under the pointer instead.
			const check = () => {
				if (!node.isConnected) return;
				const next = measureLayout(node);
				const d = { x: last.x - next.x, y: last.y - next.y };
				last = next;
				if (Math.abs(d.x) < 0.5 && Math.abs(d.y) < 0.5) return;
				const a = axis();
				if (drag?.active) {
					drag.shift -= d[a];
					drag.offset += d[a];
					place(drag.offset);
					return;
				}
				if (shouldReduceMotion()) return;
				const current = currentTranslate(node);
				const from = { x: d.x + current.x, y: d.y + current.y };
				controls?.stop();
				setTranslate(node, from);
				const { transition } = untrack(itemProps);
				controls = animate(node, { x: [from.x, 0], y: [from.y, 0] }, transition);
			};
			const mutations = new MutationObserver(check);
			mutations.observe(parent, { childList: true });
			const unlisten = onRelayout(parent, check);
			const win = node.ownerDocument.defaultView ?? window;
			const rebase = () => {
				if (node.isConnected) last = measureLayout(node);
			};
			win.addEventListener('scroll', rebase, { capture: true, passive: true });
			win.addEventListener('resize', rebase);

			const point = (e: PointerEvent) => (axis() === 'y' ? e.pageY : e.pageX);
			const move = (e: PointerEvent) => {
				if (!drag || e.pointerId !== drag.pointerId) return;
				const p = point(e);
				// motion/react's pan starts once the pointer has travelled 3px.
				if (!drag.active) {
					if (Math.abs(p - drag.start) < 3) return;
					drag.active = true;
					controls?.stop();
				}
				const now = e.timeStamp;
				const dt = now - drag.lastTime;
				if (p !== drag.lastPoint && dt > 0) drag.velocity = ((p - drag.lastPoint) / dt) * 1000;
				drag.lastPoint = p;
				drag.lastTime = now;
				drag.offset = drag.base + (p - drag.start) - drag.shift;
				const bounds = untrack(itemProps).dragConstraints?.();
				if (bounds) {
					const a = axis();
					const own = layoutBox(node, a);
					const rect = bounds.getBoundingClientRect();
					const box =
						a === 'y' ? { min: rect.top, max: rect.bottom } : { min: rect.left, max: rect.right };
					drag.offset = Math.min(Math.max(drag.offset, box.min - own.min), box.max - own.max);
				}
				place(drag.offset);
				if (p !== drag.start) updateOrder(read(), drag.offset, drag.velocity);
			};
			const end = (e: PointerEvent) => {
				if (!drag || e.pointerId !== drag.pointerId) return;
				const { active, offset, velocity } = drag;
				drag = undefined;
				stopListening();
				if (!active) return;
				// dragSnapToOrigin: motion/react's inertia with both bounds at 0, which springs
				// home carrying the release velocity.
				const a = axis();
				const { release, onDragEnd } = untrack(itemProps);
				controls?.stop();
				controls = animate(
					node,
					{ [a]: [offset, 0] },
					release ?? {
						type: 'inertia',
						velocity,
						min: 0,
						max: 0,
						bounceStiffness: 200,
						bounceDamping: 40,
						timeConstant: 750,
						restDelta: 1,
						restSpeed: 10,
					},
				);
				void controls.then(() => {
					if (!drag) node.style.zIndex = '';
				});
				onDragEnd?.();
			};
			let stopListening = () => {};
			// Svelte's `on`, so a child's declarative onpointerdown that stops propagation (a
			// remove button) keeps the drag from starting, as in React.
			const begin = (e: PointerEvent) => {
				if (e.button !== 0 || drag) return;
				const p = point(e);
				drag = {
					pointerId: e.pointerId,
					start: p,
					base: currentTranslate(node)[axis()],
					shift: 0,
					active: false,
					lastPoint: p,
					lastTime: e.timeStamp,
					velocity: 0,
					offset: 0,
				};
				const offMove = on(win, 'pointermove', move);
				const offUp = on(win, 'pointerup', end);
				const offCancel = on(win, 'pointercancel', end);
				stopListening = () => {
					offMove();
					offUp();
					offCancel();
				};
			};
			const offDown = on(node, 'pointerdown', (e: PointerEvent) => {
				if (untrack(itemProps).dragListener !== false) begin(e);
			});
			const own = untrack(itemProps).dragControls;
			own?._bind(begin);
			// motion/react leaves the cross axis to the browser while dragging one axis.
			node.style.touchAction = axis() === 'y' ? 'pan-x' : 'pan-y';

			return () => {
				items.delete(node);
				own?._bind(undefined);
				offDown();
				stopListening();
				unlisten();
				mutations.disconnect();
				win.removeEventListener('scroll', rebase, { capture: true });
				win.removeEventListener('resize', rebase);
				controls?.stop();
			};
		},
	};
}

/**
 * `useAnimationControls()` from motion/react: an element animated by hand. Attach `attach` to
 * the element (`<motion.div animate={controls}>`), then `set` jumps it and `start` animates it.
 */
export function animationControls(): {
	attach: Attachment<HTMLElement | SVGElement>;
	set(values: Record<string, string | number>): void;
	start(target: MotionTarget): Promise<void>;
} {
	const nodes = new Set<HTMLElement | SVGElement>();
	const running = new Map<Element, ReturnType<typeof animate>>();
	// The values `set` wrote, so `start` animates from them as motion/react does.
	let from: Record<string, string | number> = {};
	return {
		attach(node) {
			nodes.add(node);
			return () => {
				nodes.delete(node);
				running.get(node)?.stop();
				running.delete(node);
			};
		},
		set(values) {
			from = { ...from, ...values };
			for (const node of nodes) {
				running.get(node)?.stop();
				applyInstant(node, values);
			}
		},
		async start(target) {
			const { values, transition } = split(target);
			const keyframes: Record<string, unknown> = { ...values };
			for (const [key, value] of Object.entries(values)) {
				if (key in from && !Array.isArray(value)) keyframes[key] = [from[key], value];
			}
			from = {};
			await Promise.all(
				Array.from(nodes, (node) => {
					running.get(node)?.stop();
					const controls = animateValues(node, keyframes as DOMKeyframesDefinition, transition);
					running.set(node, controls);
					return controls;
				}),
			);
		},
	};
}

export interface LayoutIdProps {
	/** motion/react's `layoutId`. Undefined takes the element out of its shared layout. */
	id: string | undefined;
	/** The transition of the morph, as the entering element's `transition`. */
	transition?: AnimationOptions;
}

// Elements by layoutId, in mount order.
const layoutMembers = new Map<string, Set<HTMLElement | SVGElement>>();
// Leaving elements a newer member has taken over: their exit keeps its opacity, and the morph
// moves and sizes them.
const layoutFollowers = new WeakSet<Element>();
// Children that keep their own size while an ancestor morphs (`layout` on a child, which
// motion/react scale-corrects).
const layoutCorrected = new Set<HTMLElement | SVGElement>();

/**
 * `layoutId` on a `motion.*` element: when an element mounts while another with the same id is
 * still on the page (leaving, under an exit), it starts in the leaving element's box and morphs
 * into its own with a transform, as motion/react's shared layout does. The leaving one follows
 * the same box and keeps fading with its exit; the entering one fades in over the first half.
 * The id is read when the element mounts, so a later id only joins the group. While it has an id,
 * the element scales about its centre, as motion/react's projection draws it.
 */
export function layoutId(props: () => LayoutIdProps): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		let current: string | undefined;
		let first = true;
		let stop: (() => void) | undefined;
		// motion/react draws a layoutId element's transform through its projection, which puts the
		// origin at the centre whatever the style says; the element's own origin comes back when it
		// leaves the group.
		let ownOrigin: string | undefined;
		const restoreOrigin = () => {
			if (ownOrigin === undefined) return;
			node.style.transformOrigin = ownOrigin;
			ownOrigin = undefined;
		};
		$effect(() => {
			const { id, transition } = props();
			untrack(() => {
				const mounting = first;
				first = false;
				if (id === current) return;
				if (current) layoutMembers.get(current)?.delete(node);
				current = id;
				if (!id) {
					restoreOrigin();
					return;
				}
				ownOrigin ??= node.style.transformOrigin;
				node.style.transformOrigin = '50% 50% 0px';
				let members = layoutMembers.get(id);
				if (!members) layoutMembers.set(id, (members = new Set()));
				const previous = [...members].filter((member) => member.isConnected).at(-1);
				members.add(node);
				if (mounting && previous && !shouldReduceMotion()) {
					// The element's own `motion` attachment writes its first values in an effect after
					// this one; start once this flush is done, before the frame paints.
					const follow = previous;
					let cancelled = false;
					stop = () => (cancelled = true);
					queueMicrotask(() => {
						if (!cancelled && node.isConnected) stop = morph(follow, node, transition);
					});
				}
			});
		});
		return () => {
			stop?.();
			restoreOrigin();
			if (current) {
				const members = layoutMembers.get(current);
				members?.delete(node);
				if (members?.size === 0) layoutMembers.delete(current);
			}
		};
	};
}

/** `layout` on a child of a `layoutId` element: it keeps its size while the parent morphs. */
export const layoutCorrect: Attachment<HTMLElement | SVGElement> = (node) => {
	layoutCorrected.add(node);
	return () => layoutCorrected.delete(node);
};

type Box = { x: number; y: number; width: number; height: number };

/** The element's box without its own transform. */
function untransformedBox(node: HTMLElement | SVGElement): Box {
	const saved = node.style.transform;
	node.style.transform = 'none';
	const { left, top, width, height } = node.getBoundingClientRect();
	node.style.transform = saved;
	return { x: left, y: top, width, height };
}

/** The transform that draws `natural` (the element's untransformed box) as `box`. */
function boxTransform(node: Element, natural: Box, box: Box) {
	const win = node.ownerDocument.defaultView;
	const [ox = 0, oy = 0] = (win?.getComputedStyle(node).transformOrigin ?? '')
		.split(' ')
		.map((part) => parseFloat(part) || 0);
	const sx = natural.width ? box.width / natural.width : 1;
	const sy = natural.height ? box.height / natural.height : 1;
	const tx = box.x - natural.x - ox * (1 - sx);
	const ty = box.y - natural.y - oy * (1 - sy);
	return { transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`, sx, sy };
}

const mixBox = (from: Box, to: Box, p: number): Box => ({
	x: from.x + (to.x - from.x) * p,
	y: from.y + (to.y - from.y) * p,
	width: from.width + (to.width - from.width) * p,
	height: from.height + (to.height - from.height) * p,
});

// motion/react's crossfade: the entering element fades in over the first half of the morph.
const crossfadeIn = (p: number) => circOut(Math.min(1, Math.max(0, p / 0.5)));

function morph(
	follow: HTMLElement | SVGElement,
	lead: HTMLElement | SVGElement,
	transition: AnimationOptions | undefined,
) {
	const drawn = follow.getBoundingClientRect();
	const from: Box = { x: drawn.left, y: drawn.top, width: drawn.width, height: drawn.height };
	layoutFollowers.add(follow);
	const saved = { transform: lead.style.transform, opacity: lead.style.opacity };
	const corrected = [...layoutCorrected].filter((child) => lead.contains(child));
	const correctedSaved = corrected.map((child) => child.style.transform);
	let progress = 0;
	let done = false;
	// Written after Motion's render step each frame, so the follower's own running animations
	// (its exit's scale, a slot it was heading to) don't move it off the shared box.
	const render = () => {
		// The entering element's own box and its corrected children's, measured every frame with
		// no transforms on: a scroll or reflow while it morphs moves where it lands.
		lead.style.transform = 'none';
		for (const child of corrected) child.style.transform = 'none';
		const leadBox = untransformedBox(lead);
		const children = corrected.map((child) => child.getBoundingClientRect());
		const box = mixBox(from, leadBox, progress);
		const leading = boxTransform(lead, leadBox, box);
		lead.style.transform = leading.transform;
		lead.style.opacity = String(crossfadeIn(progress));
		corrected.forEach((child, i) => {
			// Keep the child at its own size and its offset from the parent's corner.
			const own = children[i];
			const local = {
				x: own.left - leadBox.x,
				y: own.top - leadBox.y,
				width: own.width,
				height: own.height,
			};
			const target = {
				x: local.x / leading.sx,
				y: local.y / leading.sy,
				width: own.width / leading.sx,
				height: own.height / leading.sy,
			};
			child.style.transform = boxTransform(child, local, target).transform;
		});
		if (follow.isConnected) {
			follow.style.transform = boxTransform(follow, untransformedBox(follow), box).transform;
		}
	};
	const finish = () => {
		if (done) return;
		done = true;
		cancelFrame(render);
		lead.style.transform = saved.transform;
		lead.style.opacity = saved.opacity;
		corrected.forEach((child, i) => (child.style.transform = correctedSaved[i]));
	};
	render();
	frame.postRender(render, true);
	const options: ValueAnimationTransition<number> = {
		...(transition as ValueAnimationTransition<number> | undefined),
		onUpdate: (latest) => (progress = latest),
	};
	const controls = animate(0, 1, options);
	void controls.then(() => {
		progress = 1;
		render();
		finish();
	});
	return () => {
		controls.stop();
		finish();
	};
}
