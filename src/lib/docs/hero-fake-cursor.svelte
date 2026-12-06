<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/hero-shared.tsx @ 033f95e7 (FakeCursor) -->
<script lang="ts">
	import type { MotionValue } from 'motion';
	import { cn } from '#lib/utils.js';

	/** The scripted pointer: an arrow whose tip sits at (x, y), shrinking on a
	 *  click. Shared by every example so they all point the same way. */
	let {
		x,
		y,
		scale,
		opacity,
		class: className,
		size = 18,
	}: {
		x: MotionValue<number>;
		y: MotionValue<number>;
		scale: MotionValue<number>;
		opacity: MotionValue<number>;
		/** A z-index, where the example lifts something over the page (a drag's
		 *  ghost) that the cursor must stay above. */
		class?: string;
		/** The drawing's box, in px: 18 inside the small example frames, 24
		 *  (the arrow a real pointer's size) over a full-size component. */
		size?: number;
	} = $props();
	// The arrow's tip sits a sixth of the box in from its corner.
	const inset = $derived(-size / 6);

	// Svelte: motion/react's `style={{ x, y, scale, opacity }}`, written on each change.
	const follow = (node: HTMLElement) => {
		const write = () => {
			node.style.transform = `translateX(${x.get()}px) translateY(${y.get()}px) scale(${scale.get()})`;
			node.style.opacity = String(opacity.get());
		};
		write();
		const offs = [x, y, scale, opacity].map((v) => v.on('change', write));
		return () => offs.forEach((off) => off());
	};
</script>

<span
	aria-hidden="true"
	class={cn('pointer-events-none absolute z-30 origin-top-left', className)}
	style:left="{inset}px"
	style:top="{inset}px"
	{@attach follow}
>
	<svg width={size} height={size} viewBox="0 0 24 24">
		<path
			d="m4 4 7.07 17 2.51-7.39L21 11.07z"
			stroke-width="1.5"
			stroke-linejoin="round"
			class="fill-foreground stroke-background"
		/>
	</svg>
</span>
