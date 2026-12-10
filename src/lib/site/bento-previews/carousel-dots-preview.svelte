<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (CarouselDotsPreview) -->
<script lang="ts">
	import { CarouselDots } from '#lib/components/ui/carousel-dots/index.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { slideVariants, useSlideDirection } from '#lib/docs/slide-direction.svelte.js';
	import { usePreviewPlayback } from '#lib/docs/preview-playback.js';

	const CAROUSEL_SLIDES = ['Inbox', 'Drafts', 'Sent', 'Archive'];

	/** A small carousel on the dots' built-in autoplay: the current pill fills,
	 *  then the next slide comes in from the right. A dot picked by hand slides
	 *  the label from its side. Hover the slide to pause. */
	const slides = useSlideDirection();
	let hovering = $state(false);
	const playback = usePreviewPlayback();
	// Svelte: AnimatePresence's initial={false}; the labels share one grid cell, so a
	// leaving one takes no space, as popLayout arranges upstream.
	const group = presenceGroup();
	const slideMotion = (): MotionProps => ({
		initial: group.initial(slideVariants.enter(slides.direction)),
		animate: slideVariants.center,
	});
</script>

<div class="flex flex-col items-center gap-3">
	<div
		role="presentation"
		class="grid h-16 w-48 place-items-center overflow-hidden rounded-xl border border-border/60 bg-background"
		onmouseenter={() => (hovering = true)}
		onmouseleave={() => (hovering = false)}
		{@attach group.attach}
	>
		{#key slides.slide}
			<span
				class="col-start-1 row-start-1 text-site-body text-foreground"
				style={motionStyle(slideMotion)}
				{@attach motion(slideMotion)}
				out:presence={{ exit: slideVariants.exit(slides.direction) }}
			>
				{CAROUSEL_SLIDES[slides.slide]}
			</span>
		{/key}
	</div>
	<div {...slides.markByHand}>
		<CarouselDots
			count={CAROUSEL_SLIDES.length}
			value={slides.slide}
			onValueChange={slides.onValueChange}
			autoplay={{ duration: 2400, paused: hovering || !playback() }}
			getLabel={(i: number) => `Show ${CAROUSEL_SLIDES[i]}`}
		/>
	</div>
</div>
