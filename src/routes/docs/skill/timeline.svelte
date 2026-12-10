<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/timeline.tsx @ d26eb157 (Timeline) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// The "What it does" timeline: one continuous line from the top of the first
	// title to the end of the last description. With a mouse there are no resting dots: ONE dot
	// glides between steps with fluid hover on the fast spring, lighting the
	// lines above and below it (each brightest at the dot, fading away from it)
	// and bringing the step's title up to full strength. Touch screens, which
	// cannot hover, show every dot instead.
	// ---------------------------------------------------------------------------
	// Svelte: the motion values reach the elements through `follow` (motion/react binds them as
	// `style`). The dot's y sits on a wrapper so its scale can animate on the dot itself.
	import { animate, motionValue, type AnimationPlaybackControls, type MotionValue } from 'motion';
	import type { Attachment } from 'svelte/attachments';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import TimelineStep from './timeline-step.svelte';

	let { steps }: { steps: Array<{ title: string; body: string }> } = $props();

	/** The dot: 6px, like CarouselDots. */
	const DOT = 6;
	/** The title's line is 16px tall with its text starting 5px down, so its
	 *  vertical center sits 13px below the step's top. The dot centers there. */
	const TITLE_CENTER = 13;
	/** One axis for everything: the line's center, 4px in. The 1px line sits
	 *  half a pixel either side of it; every dot centers on it. */
	const AXIS = 4;
	const LINE_LEFT = AXIS - 0.5;
	const DOT_LEFT = AXIS - DOT / 2;
	/** The highlight lines are drawn at this height and scaled to length, so the
	 *  spring moves a transform, never layout. */
	const LINE_BASE = 100;
	/** The dot's size while hidden: it grows from nothing as it fades in, and
	 *  shrinks back to nothing as it fades out. */
	const DOT_HIDDEN_SCALE = 0;

	const dotCenter = (top: number) => top + TITLE_CENTER;
	/** Where the title's text starts inside a step, 8px above its center. The
	 *  line begins here on the first step. */
	const TITLE_TOP = TITLE_CENTER - 8;

	let listEl = $state<HTMLOListElement | null>(null);
	const hover = useFluidHover(() => listEl);

	const active = $derived(
		hover.isMeasured && hover.activeIndex !== null ? hover.activeIndex : null,
	);
	const centers = $derived(hover.itemRects.map((r) => dotCenter(r.top)));

	// A stretch of the line between two y positions.
	const segment = (from: number, to: number) => ({
		y: from,
		scaleY: Math.max(to - from, 0) / LINE_BASE,
	});
	// The highlight runs from the hovered dot's edge to the neighbor dots'
	// centers, over the one continuous line.
	// After the pointer leaves, the highlight fades out where it last was
	// instead of sliding back to the first step.
	let lastActive = 0;
	const i = $derived.by(() => {
		if (active !== null) lastActive = active;
		return active ?? lastActive;
	});
	// The line runs from the top of the first title to the end of the last
	// description, past the first and last dots.
	const lineStart = $derived.by(() => {
		const first = hover.itemRects[0];
		return first ? first.top + TITLE_TOP : 0;
	});
	const lineEnd = $derived.by(() => {
		const last = hover.itemRects[hover.itemRects.length - 1];
		return last ? last.top + last.height : 0;
	});
	const above = $derived(
		centers[i] !== undefined ? segment(centers[i - 1] ?? lineStart, centers[i] - DOT / 2) : null,
	);
	const below = $derived(
		centers[i] !== undefined ? segment(centers[i] + DOT / 2, centers[i + 1] ?? lineEnd) : null,
	);
	const shown = $derived(active !== null);
	const dotY = $derived(centers[i] !== undefined ? centers[i] - DOT / 2 : 0);
	const aboveAt = $derived(above ?? { y: 0, scaleY: 0 });
	const belowAt = $derived(below ?? { y: 0, scaleY: 0 });

	// Positions live in motion values so they can jump or glide. While the
	// highlight is hidden they jump: it appears on the step you enter and
	// fades out where you left it, never sliding in from elsewhere. While it
	// shows, they glide on the fast spring.
	const dotYMv = motionValue(0);
	const aboveYMv = motionValue(0);
	const aboveSMv = motionValue(0);
	const belowYMv = motionValue(0);
	const belowSMv = motionValue(0);
	let wasShown = false;
	$effect(() => {
		const glide = wasShown && shown;
		const moves: Array<[MotionValue<number>, number]> = [
			[dotYMv, dotY],
			[aboveYMv, aboveAt.y],
			[aboveSMv, aboveAt.scaleY],
			[belowYMv, belowAt.y],
			[belowSMv, belowAt.scaleY],
		];
		const controls: Array<AnimationPlaybackControls | null> = moves.map(([mv, to]) => {
			if (glide) return animate(mv, to, spring.fast);
			mv.jump(to);
			return null;
		});
		wasShown = shown;
		return () => controls.forEach((c) => c?.stop());
	});

	/** Writes a y (and a scaleY) motion value to the element's transform, every change. */
	const follow =
		(y: MotionValue<number>, scaleY?: MotionValue<number>): Attachment<HTMLElement> =>
		(node) => {
			const write = () => {
				node.style.transform =
					`translateY(${y.get()}px)` + (scaleY ? ` scaleY(${scaleY.get()})` : '');
			};
			write();
			const offY = y.on('change', write);
			const offS = scaleY?.on('change', write);
			return () => {
				offY();
				offS?.();
			};
		};
	const dotMotion = (): MotionProps => ({
		initial: { opacity: 0, scale: DOT_HIDDEN_SCALE },
		animate: { opacity: shown ? 1 : 0, scale: shown ? 1 : DOT_HIDDEN_SCALE },
		transition: {
			scale: spring.fast,
			opacity: shown ? spring.fast : { ...spring.fast, delay: spring.fast.duration / 2 },
		},
	});
	const lineAboveMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: shown && above ? 1 : 0 },
		transition: spring.fast,
	});
	const lineBelowMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: shown && below ? 1 : 0 },
		transition: spring.fast,
	});
</script>

<!-- mt-2: 16px under the section title instead of the usual 8px, so the
     heading doesn't crowd the line's first stretch. -->
<ol bind:this={listEl} class="relative mt-2 flex flex-col" {...hover.handlers}>
	<!-- One continuous line, from the top of the first title to the end
	     of the last description. -->
	{#if centers.length > 0}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute top-0 w-px bg-border"
			style:left="{LINE_LEFT}px"
			style:top="{lineStart}px"
			style:height="{lineEnd - lineStart}px"
		></span>
	{/if}
	<!-- The gliding highlight: dot, line above, line below. -->
	<span
		aria-hidden="true"
		class="pointer-events-none absolute top-0 z-10"
		style:left="{DOT_LEFT}px"
		style:width="{DOT}px"
		style:height="{DOT}px"
		{@attach follow(dotYMv)}
	>
		<!-- Scales up from 0 with the fade on the way in, and back down to 0 on
		     the way out, both on the fast spring. Leaving, the fade waits half
		     the spring so the shrink reads before the dot goes transparent. -->
		<span
			class="block size-full rounded-full bg-foreground"
			style={motionStyle(dotMotion)}
			{@attach motion(dotMotion)}
		></span>
	</span>
	<span
		aria-hidden="true"
		class="pointer-events-none absolute top-0 z-10 w-px origin-top bg-gradient-to-t from-muted-foreground/70 to-transparent"
		style:left="{LINE_LEFT}px"
		style:height="{LINE_BASE}px"
		{@attach follow(aboveYMv, aboveSMv)}
		style={motionStyle(lineAboveMotion)}
		{@attach motion(lineAboveMotion)}
	></span>
	<span
		aria-hidden="true"
		class="pointer-events-none absolute top-0 z-10 w-px origin-top bg-gradient-to-b from-muted-foreground/70 to-transparent"
		style:left="{LINE_LEFT}px"
		style:height="{LINE_BASE}px"
		{@attach follow(belowYMv, belowSMv)}
		style={motionStyle(lineBelowMotion)}
		{@attach motion(lineBelowMotion)}
	></span>
	{#each steps as step, index (step.title)}
		<TimelineStep
			{index}
			title={step.title}
			active={active === index}
			registerItem={hover.registerItem}
		>
			{step.body}
		</TimelineStep>
	{/each}
</ol>
