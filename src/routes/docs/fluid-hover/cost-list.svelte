<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ d26eb157 (CostList) -->
<script lang="ts">
	import { useShape } from '#lib/shape-context/index.js';
	import { pickNearest, useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import FluidRow from './fluid-row.svelte';
	import { COST_ROWS, COST_WINDOW, EMPTY_METER, type CostMeter } from './demos.js';

	let { onMeter }: { onMeter: (m: CostMeter) => void } = $props();

	let container = $state<HTMLDivElement | null>(null);
	const shape = useShape();
	const hover = useFluidHover(() => container);

	// The meter lives in a ref and is published once per frame, so measuring
	// never adds a render per move to what it measures.
	let meter: CostMeter = EMPTY_METER;
	let inside = false;
	const picks: number[] = [];
	let publishFrame: number | null = null;
	const publish = () => {
		if (publishFrame !== null) return;
		publishFrame = requestAnimationFrame(() => {
			publishFrame = null;
			onMeter({ ...meter });
		});
	};

	const timePick = (e: MouseEvent) => {
		const el = container;
		if (!el) return;
		const t0 = performance.now();
		pickNearest({
			axis: 'y',
			point: { x: e.clientX, y: e.clientY },
			rects: hover.itemRects,
			containerRect: el.getBoundingClientRect(),
			scroll: { x: el.scrollLeft, y: el.scrollTop },
			border: { x: el.clientLeft, y: el.clientTop },
			layoutSize: { width: el.offsetWidth, height: el.offsetHeight },
		});
		const ms = performance.now() - t0;
		picks.push(ms);
		if (picks.length > COST_WINDOW) picks.shift();
		meter = {
			...meter,
			moves: meter.moves + 1,
			avgMs: picks.reduce((a, b) => a + b, 0) / picks.length,
			maxMs: Math.max(meter.maxMs, ms),
		};
		publish();
	};

	// Watch the highlight's inline style frame by frame: a transform change is
	// a frame of travel, a change to any layout property is a layout write.
	$effect(() => {
		let raf = 0;
		let prev: { el: Element | null; transform: string; layout: string } = {
			el: null,
			transform: '',
			layout: '',
		};
		let last = performance.now();
		const tick = () => {
			raf = requestAnimationFrame(tick);
			const now = performance.now();
			const frame = now - last;
			last = now;
			const el = container;
			if (!el) return;
			if (inside && frame > meter.longestFrameMs) {
				meter = { ...meter, longestFrameMs: frame };
				publish();
			}
			const els = el.querySelectorAll<HTMLElement>('[data-slot="fluid-hover-highlight"]');
			const highlight = els[els.length - 1] ?? null;
			if (meter.highlights !== els.length) {
				meter = { ...meter, highlights: els.length };
				publish();
			}
			if (!highlight) {
				prev = { el: null, transform: '', layout: '' };
				return;
			}
			const transform = highlight.style.transform;
			const layout = `${highlight.style.top}|${highlight.style.left}|${highlight.style.width}|${highlight.style.height}`;
			if (prev.el === highlight) {
				const travelling = transform !== prev.transform;
				const layoutChanged = layout !== prev.layout;
				if (travelling || layoutChanged) {
					meter = {
						...meter,
						transformFrames: meter.transformFrames + (travelling ? 1 : 0),
						layoutWrites: meter.layoutWrites + (layoutChanged ? 1 : 0),
					};
					publish();
				}
			}
			prev = { el: highlight, transform, layout };
		};
		raf = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(raf);
			if (publishFrame !== null) cancelAnimationFrame(publishFrame);
		};
	});
</script>

<!-- scroll-py-1: a row focused at an edge stops 4px short of it, so its
     focus ring isn't cut by the scroll box. -->
<div
	bind:this={container}
	class="relative flex max-h-64 w-full scroll-py-1 flex-col gap-0.5 overflow-y-auto p-2"
	role="presentation"
	onmouseenter={() => {
		inside = true;
		hover.handlers.onmouseenter();
	}}
	onmouseleave={() => {
		inside = false;
		hover.handlers.onmouseleave();
	}}
	onclick={hover.handlers.onclick}
	onmousemove={(e) => {
		inside = true;
		timePick(e);
		hover.handlers.onmousemove(e);
	}}
>
	<FluidHoverHighlight {hover} class={shape.bg} />
	{#each COST_ROWS as label, i (label)}
		<FluidRow index={i} registerItem={hover.registerItem}>{label}</FluidRow>
	{/each}
</div>
