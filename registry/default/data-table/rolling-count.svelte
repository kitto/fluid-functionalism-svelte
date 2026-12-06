<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (RollingCount) -->
<script lang="ts">
	import { animate } from 'motion';
	import { untrack } from 'svelte';
	import { spring } from '#lib/springs.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';

	/** A count whose digits roll when it changes: the ones that changed slide
	 *  out and the new ones in, upward as the count grows and downward as it
	 *  shrinks, and its box springs to the new width (9 to 10), so what
	 *  follows glides. Use inside `tabular-nums`. Purely visual: give the
	 *  number to screen readers some other way. */
	let { value }: { value: number } = $props();

	// A digit on its way in or out: half a line up or down, by which way the
	// count went.
	const DIGIT = {
		enter: (dir: number) => ({ y: `${dir * 0.5}em`, opacity: 0, filter: 'blur(2px)' }),
		shown: { y: '0em', opacity: 1, filter: 'blur(0px)' },
		exit: (dir: number) => ({ y: `${dir * -0.5}em`, opacity: 0, filter: 'blur(2px)' }),
	};

	const reduceMotion = $derived.by(useReducedMotion());
	// Which way it went, kept from the last change.
	let last = untrack(() => value);
	let dir = $state(1);
	$effect.pre(() => {
		if (value === last) return;
		dir = value > last ? 1 : -1;
		last = value;
	});
	const text = $derived(String(value));
	let box = $state<HTMLSpanElement | null>(null);
	let inner = $state<HTMLSpanElement | null>(null);
	let width: number | null = null;
	$effect(() => {
		void text.length;
		const reduce = reduceMotion;
		if (!box || !inner) return;
		const el = box;
		const next = inner.offsetWidth;
		const from = width;
		width = next;
		if (from === null || from === next || reduce) return;
		// Measured, never "auto"; set before paint so the first frame holds
		// the old width.
		el.style.width = `${from}px`;
		const run = animate(el, { width: [from, next] }, spring.moderate);
		run.then(() => {
			el.style.width = '';
		});
		return () => run.stop();
	});
	// AnimatePresence initial={false}: the digits on screen at mount don't roll in.
	const group = presenceGroup();
</script>

<span bind:this={box} class="inline-flex justify-end align-bottom">
	<span bind:this={inner} class="inline-flex" {@attach group.attach}>
		<!-- Keyed from the right: the units stay the units when a digit
		     is added in front. -->
		{#each text.split('') as char, i (text.length - i)}
			{@const digitMotion = (): MotionProps => ({
				initial: reduceMotion ? false : group.initial(DIGIT.enter(untrack(() => dir))),
				animate: DIGIT.shown,
				transition: spring.moderate,
			})}
			<span class="relative inline-flex">
				{#key char}
					<span
						class="inline-block"
						style={motionStyle(digitMotion)}
						{@attach motion(digitMotion)}
						out:presence={{
							exit: reduceMotion ? { opacity: 0, transition: { duration: 0 } } : DIGIT.exit(dir),
							transition: spring.moderate,
							pop: true,
						}}
					>
						{char}
					</span>
				{/key}
			</span>
		{/each}
	</span>
</span>
