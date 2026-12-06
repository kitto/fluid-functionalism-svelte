<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ 033f95e7 (SettingRow) -->
<script lang="ts" module>
	import { spring } from '#lib/springs.js';

	/** How far a setting's value travels as it rolls in or out. */
	const ROLL = 16;
	/** The trigger's edge fade while values roll: clear across the text's
	 *  line, fading out over the top and bottom quarter. */
	const ROLL_MASK = 'linear-gradient(to bottom, transparent, #000 25%, #000 75%, transparent)';

	/** The trigger's parts as they line up on screen (the key and chevron are
	 *  reordered with CSS order), the key included, the chevron not. */
	function inVisualOrder(trigger: HTMLElement): HTMLElement[] {
		return [...trigger.children]
			.filter(
				(el): el is HTMLElement => el instanceof HTMLElement && el.dataset.rollCopy === undefined,
			)
			.map((el, i) => ({ el, i, order: Number(getComputedStyle(el).order) || 0 }))
			.sort((a, b) => a.order - b.order || a.i - b.i)
			.map(({ el }) => el);
	}

	/** A shortcut key's chip, pressed: down 2px a side on its 18px. */
	const KEY_PRESS = 0.85;

	/** What rolls in a trigger: its first part, the value's text (a select's
	 *  icon and label, the accent's name). The key and chevron hold still, and
	 *  the accent's swatch fades from one color to the next instead (the
	 *  site's color transition). */
	function rollingParts(trigger: HTMLElement): HTMLElement[] {
		const first = trigger.firstElementChild;
		return first instanceof HTMLElement ? [first] : [];
	}

	/** The trigger's content as it shows now, to play the old value out once
	 *  the new one is in. */
	function snapshotOf(trigger: HTMLElement): HTMLElement | null {
		const parts = inVisualOrder(trigger);
		if (!parts.length) return null;
		const copy = document.createElement('span');
		copy.setAttribute('aria-hidden', 'true');
		copy.dataset.rollCopy = '';
		for (const part of parts) {
			const clone = part.cloneNode(true) as HTMLElement;
			clone.style.removeProperty('transform');
			clone.style.removeProperty('opacity');
			clone.removeAttribute('id');
			// At the size it has in the trigger: out of it, the trigger's own
			// rules (the swatch's size) no longer reach the copy.
			clone.style.width = getComputedStyle(part).width;
			clone.style.flexShrink = '0';
			// Only the value leaves: the rest stays put in the trigger, so the
			// copy only keeps its room.
			if (part !== trigger.firstElementChild) clone.style.visibility = 'hidden';
			copy.append(clone);
		}
		return copy;
	}
</script>

<script lang="ts">
	/**
	 * A setting: its label, then its control with the keyboard shortcut inside
	 * it, in view without a hover, in the key chip the settings toast shows
	 * when it's pressed. Touch screens drop the keys: there's no keyboard to
	 * press them on.
	 *
	 * `index` is the value's place in its menu. When it changes (a shortcut
	 * cycling it, or a pick), the values roll like a list: the new one comes
	 * in from where it sits, from below going down the menu, from above going
	 * up or wrapping back to the top, while the old one leaves the other way,
	 * blurring as it fades. Both pass through a fade at the trigger's top and
	 * bottom edges, as a list scrolls under a scroll fade.
	 */
	import { mount, unmount, untrack, type Snippet } from 'svelte';
	import { animate } from 'motion';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import { KeyCap } from '#lib/key-cap/index.js';
	import { useSettingHover, useSettingInset } from './settings-context.js';

	let {
		label,
		shortcut,
		index,
		hoverIndex,
		children,
	}: {
		label: string;
		shortcut?: string;
		index?: number;
		/** The row's fixed place in the list's fluid hover. */
		hoverIndex: number;
		children: Snippet;
	} = $props();

	// The chevron's size, for the accent swatch to take the same room.
	const sizeClasses = useSize();
	const inset = useSettingInset();
	const reduceMotion = $derived.by(useReducedMotion());
	let controlRef = $state<HTMLSpanElement | null>(null);
	// The control's trigger button, once mounted, to hold the shortcut key.
	// Svelte: read once the control is bound, which is after its children mount.
	const trigger = $derived(controlRef?.querySelector('button') ?? null);

	// The trigger joins the list's fluid hover: the highlight sits on it, and
	// a click anywhere on the row (its label too) goes to it.
	const registerHover = useSettingHover();
	$effect(() => {
		if (!registerHover || !trigger) return;
		const i = hoverIndex;
		registerHover(i, trigger);
		return () => registerHover(i, null);
	});

	// The key sits in the trigger, after the value and before the chevron
	// (ordered last by the row's classes), so it reads as part of the control.
	// Hidden from the combobox's name: the value is what it reads.
	// Svelte: mounted into the trigger, where upstream portals it.
	let keyEl: HTMLElement | null = null;
	$effect(() => {
		if (!shortcut || !trigger) return;
		const target = trigger;
		const instance = mount(KeyCap, {
			target,
			props: {
				'aria-hidden': 'true',
				'data-shortcut': '',
				class: 'pointer-coarse:hidden',
				children: shortcut,
			},
		});
		keyEl = target.querySelector<HTMLElement>(':scope > [data-shortcut]');
		return () => {
			void unmount(instance);
			keyEl = null;
		};
	});

	// Pressing the key presses its chip, the way the settings toast dips on a
	// repeat press: down, held 80ms, then back on the fast spring. On window,
	// after the shortcut's own listener on document: it marks a key it acted
	// on with preventDefault, so a key typed into a field never presses.
	// When the shortcut last fired: only a change it caused rolls the value.
	// A pick from the open menu shows up in place, the menu already moved.
	let pressedAt = -Infinity;
	$effect(() => {
		if (!shortcut) return;
		const key = shortcut.toLowerCase();
		let release: ReturnType<typeof setTimeout> | undefined;
		const onKeyDown = (e: KeyboardEvent) => {
			if (!e.defaultPrevented || e.key.toLowerCase() !== key) return;
			const chip = keyEl;
			if (!chip) return;
			clearTimeout(release);
			animate(chip, { scale: KEY_PRESS }, spring.fast);
			release = setTimeout(() => animate(chip, { scale: 1 }, spring.fast), 80);
		};
		// Capture phase, ahead of the shortcut's listener: the change renders
		// before a later listener runs. A key typed into a field is stamped
		// too, harmlessly: it changes no value.
		const onKeyCapture = (e: KeyboardEvent) => {
			if (e.key.toLowerCase() === key) pressedAt = performance.now();
		};
		window.addEventListener('keydown', onKeyCapture, true);
		window.addEventListener('keydown', onKeyDown);
		return () => {
			window.removeEventListener('keydown', onKeyCapture, true);
			window.removeEventListener('keydown', onKeyDown);
			clearTimeout(release);
		};
	});

	// svelte-ignore state_referenced_locally
	let prevIndex = index;
	// The trigger's content as last rendered, to play the old value out.
	// Svelte: taken in a pre effect, before the trigger updates to the new
	// value, where upstream copies it after every render.
	let snapshot: HTMLElement | null = null;
	let leaving: HTMLElement | null = null;
	let rolls = 0;
	let entering: ReturnType<typeof animate> | null = null;
	let lastChange = 0;

	$effect.pre(() => {
		const next = index;
		untrack(() => {
			if (next === prevIndex || !trigger) return;
			snapshot = snapshotOf(trigger);
		});
	});

	// After the update: the new value is already in the DOM, and the roll has
	// to start before it paints at rest.
	$effect(() => {
		const next = index;
		untrack(() => roll(next));
	});

	function roll(next: number | undefined) {
		const from = prevIndex;
		prevIndex = next;
		const old = snapshot;
		snapshot = null;
		if (next === undefined || from === undefined || from === next) return;
		if (performance.now() - pressedAt > 100) return;
		const trigger = controlRef?.querySelector('button');
		if (!trigger) return;
		// A press mid-roll drops the value still leaving.
		leaving?.remove();
		leaving = null;
		const content = rollingParts(trigger);
		if (!content.length) return;
		const y = next > from ? ROLL : -ROLL;

		// A held key repeats faster than a roll lasts: restarting it each time
		// keeps the value faded out at its start. A change within a roll's
		// length of the last one snaps to the new value instead, so a held key
		// steps through values and the next press after a pause rolls again.
		const now = performance.now();
		const quick = now - lastChange < spring.moderate.duration * 1000;
		lastChange = now;
		if (quick) {
			entering?.stop();
			entering = null;
			rolls++;
			animate(content, { opacity: 1, y: 0 }, { duration: 0 });
			trigger.style.removeProperty('mask-image');
			trigger.style.removeProperty('-webkit-mask-image');
			return;
		}

		if (old) {
			if (getComputedStyle(trigger).position === 'static') trigger.style.position = 'relative';
			// Over the new value's line, pinned by its right edge, where the
			// chevron keeps it: the trigger has already resized to the new value.
			const box = trigger.getBoundingClientRect();
			// The copy holds the key's and swatch's room too, so it spans the
			// same parts.
			const line = inVisualOrder(trigger);
			const first = line[0].getBoundingClientRect();
			const last = line[line.length - 1].getBoundingClientRect();
			Object.assign(old.style, {
				position: 'absolute',
				top: `${first.top - box.top - trigger.clientTop}px`,
				right: `${box.right - last.right - trigger.clientLeft}px`,
				height: `${first.height}px`,
				display: 'flex',
				alignItems: 'center',
				gap: getComputedStyle(trigger).columnGap,
				whiteSpace: 'nowrap',
				pointerEvents: 'none',
			});
			trigger.append(old);
			leaving = old;
		}

		trigger.style.setProperty('mask-image', ROLL_MASK);
		trigger.style.setProperty('-webkit-mask-image', ROLL_MASK);
		const current = ++rolls;
		const done = () => {
			if (current !== rolls) return;
			trigger.style.removeProperty('mask-image');
			trigger.style.removeProperty('-webkit-mask-image');
		};

		// Moderate tier: the spring moves the value, while opacity and blur run
		// linear over the same time, so the fade reads evenly across the travel.
		const enter = animate(
			content,
			reduceMotion ? { opacity: [0, 1] } : { opacity: [0, 1], y: [y, 0] },
			{ ...spring.moderate, opacity: { duration: spring.moderate.duration, ease: 'linear' } },
		);
		if (old) {
			const fade = { duration: spring.moderate.exit.duration, ease: 'linear' } as const;
			void animate(
				old,
				reduceMotion
					? { opacity: [1, 0] }
					: { opacity: [1, 0], y: [0, -y], filter: ['blur(0px)', 'blur(2px)'] },
				{ ...spring.moderate.exit, ease: 'easeIn', opacity: fade, filter: fade },
			).then(() => {
				old.remove();
				if (leaving === old) leaving = null;
			});
		}
		entering = enter;
		void enter.then(() => {
			if (entering === enter) entering = null;
			done();
		});
	}
</script>

<!-- The label holds one line; a long value truncates in its trigger. The
     Select wraps its trigger in a div, which has to give way too.
     relative: painted over the list's highlight, which sits behind the
     trigger in place of the trigger's own hover fill.
     pl-2: the label starts where the group label above it does.
     The trigger's icons follow the row's highlight too, not the button's
     own hover: a lit row thickens and darkens them wherever the pointer
     is on it, label included, and an unlit row never does. -->
<div class={cn('relative flex items-center justify-between gap-3', inset() && 'pl-2')}>
	<span class="shrink-0 whitespace-nowrap text-site-body text-muted-foreground">{label}</span>
	<span
		bind:this={controlRef}
		class={cn(
			'flex min-w-0 items-center [&>div]:min-w-0 [&_button:hover]:bg-transparent [&_button>span:nth-child(2)]:order-1 [&_button>span:nth-child(2)]:size-(--swatch)! [&_button>svg]:order-1',
			'[&_button:not([data-fluid-hover-active])>span>svg]:stroke-[1.5] [&_button:not([data-fluid-hover-active])>span>svg]:text-muted-foreground [&_button[data-fluid-hover-active]>span>svg]:stroke-[2] [&_button[data-fluid-hover-active]>span>svg]:text-foreground',
			'[&_button:not([data-fluid-hover-active])>svg]:text-muted-foreground [&_button[data-fluid-hover-active]>svg]:text-foreground',
		)}
		style:--swatch="{sizeClasses.icon}px"
	>
		{@render children()}
	</span>
</div>
