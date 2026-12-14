<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (KeylineTile) -->
<script lang="ts">
	// Svelte: upstream's layout effect is an $effect, which runs once the DOM is updated.
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useIcons, type IconName } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import KeylineGrid from './keyline-grid.svelte';
	import OutlineView from './outline-view.svelte';
	import SwapIcon from './swap-icon.svelte';
	import { readOutline, type Outline } from './path-inspect.js';
	import { GUIDE_RADIUS, useTileRadius } from './sections.svelte.js';

	let { slots, pixels = false }: { slots: IconName[]; pixels?: boolean } = $props();

	const icons = useIcons();
	const shape = useShape();
	const guide = $derived(GUIDE_RADIUS[shape.variant]);
	const radius = useTileRadius();
	let i = $state(0);
	let paused = $state(false);

	$effect(() => {
		if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const length = slots.length;
		const id = setInterval(() => (i = (i + 1) % length), 1400);
		return () => clearInterval(id);
	});

	// The icon fills the canvas, hundreds of pixels wide: ask for it at that
	// size, so an icon drawn as an image isn't a 24px one stretched.
	// Rounded up to 128px steps, so resizing doesn't fetch a PNG per pixel.
	let canvasRef = $state<HTMLSpanElement | null>(null);
	let drawnSize = $state(24);
	$effect(() => {
		const el = canvasRef;
		if (!el) return;
		const observer = new ResizeObserver(([entry]) => {
			const css = entry.contentRect.width * (window.devicePixelRatio || 1);
			drawnSize = Math.max(24, Math.ceil(css / 128) * 128) / (window.devicePixelRatio || 1);
		});
		observer.observe(el);
		return () => observer.disconnect();
	});

	const slot = $derived(slots[i]);
	// Inspect: while the pointer is on the icon itself (the tile pauses as soon
	// as it enters the tile), the icon's outline as a vector editor shows it,
	// read back from the SVG it just drew. An icon drawn as an image has none,
	// and stays as it is.
	let overIcon = $state(false);
	let outline = $state.raw<Outline | null>(null);
	// The icon on the canvas: during a swap the old one stays until it's out,
	// so the outline is read once the new one has mounted.
	let shownSlot = $state<string>(untrack(() => slots[0]));
	$effect(() => {
		void shownSlot;
		void drawnSize;
		void guide;
		const svg = canvasRef?.querySelector('svg');
		outline = overIcon && svg ? readOutline(svg) : null;
	});
	const inspecting = $derived(!!outline?.segments.length);
	// Wide tile: the square canvas sizes by height so it never overflows.
	const canvas = $derived(
		cn(
			'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
			pixels ? 'w-[82%] md:h-[82%] md:w-auto md:aspect-square' : 'w-[82%]',
		),
	);
</script>

<button
	type="button"
	onclick={(e) => {
		// Left half steps back, right half steps forward (and ← / →).
		const r = e.currentTarget.getBoundingClientRect();
		const back = e.clientX - r.left < r.width / 2;
		i = (i + (back ? slots.length - 1 : 1)) % slots.length;
	}}
	onkeydown={(e) => {
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		e.preventDefault();
		i = (i + (e.key === 'ArrowLeft' ? slots.length - 1 : 1)) % slots.length;
	}}
	onpointerenter={() => (paused = true)}
	onpointerleave={() => {
		paused = false;
		overIcon = false;
	}}
	aria-label="Showing {slot}. Left half or ← for the previous icon, right half or → for the next"
	style:border-radius={radius.tile}
	class={cn(
		'relative overflow-hidden bg-black text-left',
		pixels ? 'aspect-[3/4] md:col-span-2 md:aspect-[2/1]' : 'aspect-[3/4]',
	)}
>
	<!-- 24-unit canvas, 2-unit padding: circle 20, square 18, portrait 16×20, landscape 20×16 -->
	{#if pixels}
		<KeylineGrid {guide} class={canvas} />
	{:else}
		<svg viewBox="0 0 24 24" class={canvas} fill="none" stroke="#2a2a2a" stroke-width={0.08}>
			<circle cx="12" cy="12" r="10" />
			<rect x="3" y="3" width="18" height="18" rx={guide} />
			<rect x="4" y="2" width="16" height="20" rx={guide} />
			<rect x="2" y="4" width="20" height="16" rx={guide} />
			<path d="M12 0v24M0 12h24M0 0l24 24M24 0L0 24" stroke-dasharray="0.3 0.3" />
		</svg>
	{/if}
	<span
		bind:this={canvasRef}
		class={cn(canvas, 'transition-opacity duration-150')}
		style:color="#fff"
		style:opacity={inspecting ? 0.14 : 1}
	>
		<!-- The corner styles tile's swap: the old icon out before the new one
		     in, a slight scale and a blur, on the fast spring: the tile
		     cycles on its own, so the change stays brief. -->
		<SwapIcon
			current={slot}
			class="block"
			transition={spring.fast}
			onShown={(s) => (shownSlot = s)}
		>
			{#snippet children(shown)}
				{@const Icon = icons[shown as IconName]}
				<Icon size={drawnSize} strokeWidth={1.5} class="h-auto w-full" />
			{/snippet}
		</SwapIcon>
	</span>
	{#if inspecting && outline}<OutlineView {outline} class={canvas} />{/if}
	<!-- The icon's square: hovering it turns the inspect view on. -->
	<span
		aria-hidden="true"
		class={canvas}
		onpointerenter={() => (overIcon = true)}
		onpointerleave={() => (overIcon = false)}
	></span>
	<span
		class="absolute inset-x-6 bottom-5 flex items-baseline justify-between font-mono text-[12px]"
		style:color="rgb(255 255 255 / 0.6)"
	>
		<span>{slot}</span>
	</span>
</button>
