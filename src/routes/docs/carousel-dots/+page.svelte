<!-- Ported from mickadesign/fluid-functionalism app/docs/carousel-dots/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The two demos are inlined.
	import { CarouselDots } from '#lib/components/ui/carousel-dots/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import Code from '#lib/docs/code.svelte';
	import { useSlideDirection } from '#lib/docs/slide-direction.svelte.js';
	import { props } from '#lib/docs/api/carousel-dots.js';
	import Slide from './slide.svelte';
	import { staticCode, autoplayCode } from './code.js';

	const SLIDES = ['Inbox', 'Drafts', 'Sent', 'Archive'];
	const getLabel = (i: number) => `Show ${SLIDES[i]}`;

	const staticDemo = useSlideDirection();
	const autoplayDemo = useSlideDirection();
	let hovering = $state(false);
</script>

<svelte:head>
	<title>CarouselDots · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="CarouselDots"
	slug="carousel-dots"
	description="Dots for a carousel, static or on autoplay."
>
	<DocSection title="Static">
		<p class="text-site-body text-muted-foreground">
			Hover a dot to see its click area, then click it. The highlight glides from dot to dot.
		</p>
		<ComponentPreview code={staticCode}>
			<div class="flex flex-col items-center gap-3">
				<Slide index={staticDemo.slide} direction={staticDemo.direction} slides={SLIDES} />
				<div {...staticDemo.markByHand}>
					<CarouselDots
						count={SLIDES.length}
						value={staticDemo.slide}
						onValueChange={staticDemo.onValueChange}
						{getLabel}
					/>
				</div>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Autoplay">
		<p class="text-site-body text-muted-foreground">
			Add <Code>autoplay</Code> and the pill fills, then the next slide comes in. Hover the slide to pause.
			Reduced motion turns the timer off.
		</p>
		<ComponentPreview code={autoplayCode}>
			<div class="flex flex-col items-center gap-3">
				<div
					role="presentation"
					onmouseenter={() => (hovering = true)}
					onmouseleave={() => (hovering = false)}
				>
					<Slide index={autoplayDemo.slide} direction={autoplayDemo.direction} slides={SLIDES} />
				</div>
				<div {...autoplayDemo.markByHand}>
					<CarouselDots
						count={SLIDES.length}
						value={autoplayDemo.slide}
						onValueChange={autoplayDemo.onValueChange}
						autoplay={{ duration: 3000, paused: hovering }}
						{getLabel}
					/>
				</div>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable {props} />
	</DocSection>
</DocPage>
