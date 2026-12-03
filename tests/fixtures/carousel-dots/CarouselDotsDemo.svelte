<!-- Fixture for tests/carousel-dots-code-block.test.ts: dots that follow their own clicks. -->
<script lang="ts">
	import { CarouselDots, type CarouselDotsProps } from '#lib/components/ui/carousel-dots/index.js';

	let {
		count = 3,
		autoplay,
		progress,
		onValueChange,
	}: Partial<
		Pick<CarouselDotsProps, 'count' | 'autoplay' | 'progress' | 'onValueChange'>
	> = $props();
	let value = $state(0);
</script>

<CarouselDots
	{count}
	{value}
	{autoplay}
	{progress}
	onValueChange={(i) => {
		value = i;
		onValueChange?.(i);
	}}
/>
