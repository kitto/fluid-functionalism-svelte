<!-- Ported from mickadesign/fluid-functionalism registry/default/thinking-indicator.tsx @ 033f95e7 (ThinkingIndicator) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import {
		circleA,
		circleB,
		infinity,
		words,
		type ThinkingIndicatorProps,
	} from './thinking-indicator.js';

	let {
		class: className,
		showIcon = true,
		size,
		ref = $bindable(null),
		...props
	}: ThinkingIndicatorProps = $props();

	const sizeClasses = useSize(() => size);
	const compactStep = $derived(sizeClasses.variant === 'compact');
	let index = $state(0);
	// Reduced motion drops the infinite glyph morph and the word cycling — a
	// static glyph and label carry the same meaning without the movement.
	const reduceMotion = $derived.by(useReducedMotion());

	$effect(() => {
		if (reduceMotion) return;
		const interval = setInterval(() => {
			index = (index + 1) % words.length;
		}, 4000);
		return () => clearInterval(interval);
	});

	const longest = words.reduce((a, b) => (a.length >= b.length ? a : b));
	// Svelte: AnimatePresence's `initial={false}` for the first word.
	const cycle = presenceGroup();
	const ease = [0.4, 0, 0.2, 1] as const;
	const wordMotion = (): MotionProps => ({
		initial: cycle.initial({ y: '80%', opacity: 0 }),
		animate: { y: 0, opacity: 1, transition: { duration: 0.24, ease } },
	});
</script>

<div
	bind:this={ref}
	role="status"
	class={cn('flex items-center gap-2 px-3 py-2', className)}
	{...props}
>
	<!-- Static announcement — the cycling word display below is aria-hidden
	     so screen readers hear one "Thinking…" instead of a re-announcement
	     every 4 seconds. -->
	<span class="sr-only">Thinking…</span>
	{#if showIcon}
		<svg
			aria-hidden="true"
			width={compactStep ? 18 : 20}
			height={compactStep ? 18 : 20}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width={1.5}
			stroke-linecap="round"
			stroke-linejoin="round"
			class="text-muted-foreground shrink-0"
		>
			<!-- 4 equal quarters over 6s, easeInOut, forever. -->
			{#if reduceMotion}
				<path d={infinity} />
			{:else}
				<!-- Svelte: `attrD`, since `animate()` writes a bare `d` to style, where Chrome
				     rejects a path without path(); motion.path writes the attribute. The
				     `d` attribute is the initial value. -->
				<path
					d={circleA}
					{@attach motion(() => ({
						animate: {
							attrD: [circleA, infinity, circleB, infinity, circleA],
						},
						transition: {
							attrD: {
								duration: 6,
								ease: 'easeInOut',
								repeat: Infinity,
								times: [0, 0.25, 0.5, 0.75, 1.0],
							},
						},
					}))}
				/>
			{/if}
		</svg>
	{/if}
	<!-- Every word sits in the same grid cell. overflow-hidden clips them
	     as they roll in from below and out the top, like a slot. -->
	<span
		aria-hidden="true"
		class={cn(
			'inline-grid overflow-hidden',
			typeClass('body', compactStep ? 'compact' : 'default'),
		)}
		style:font-variation-settings={fontWeights.normal}
		{@attach cycle.attach}
	>
		<!-- An invisible copy of the longest word reserves the width, so the
		     cycle never shifts what sits next to the indicator.
		     `shimmer-text` ships with this component's CSS: transparent text
		     over a 300%-wide gradient clipped to the letters, sweeping every
		     1.5s. Its colors are light-dark() pairs, so the bright band
		     inverts per theme. -->
		<span class="col-start-1 row-start-1 invisible shimmer-text">{longest}</span>
		{#if reduceMotion}
			<span class="col-start-1 row-start-1 shimmer-text">{words[0]}</span>
		{:else}
			<!-- popLayout lets the outgoing word leave layout at once, so both
			     words overlap in the cell. The exit (0.16s) is quicker than the
			     entrance (0.24s): the old word clears before the new one lands.
			     initial={false}: the first word is already there on mount. -->
			<!-- Svelte: the words already share one grid cell, so the leaving one never takes
			     space of its own, as popLayout arranges upstream. -->
			{#key words[index]}
				<span
					class="col-start-1 row-start-1 shimmer-text"
					style={motionStyle(wordMotion)}
					{@attach motion(wordMotion)}
					out:presence={{
						exit: { y: '-80%', opacity: 0, transition: { duration: 0.16, ease } },
					}}
				>
					{words[index]}
				</span>
			{/key}
		{/if}
	</span>
</div>
