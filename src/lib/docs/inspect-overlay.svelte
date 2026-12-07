<!-- Ported from mickadesign/fluid-functionalism lib/docs/InspectOverlay.tsx @ 033f95e7 (InspectOverlay) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Inspect overlay — a design-inspector layer for ComponentPreview. It sits
	// over the whole preview *frame*: pixel rulers run along the top (above the
	// Preview/Code + Inspect toggles) and left, fitting the frame's outer border.
	// On hover it measures the deepest element under the cursor — crosshair guide
	// lines at its box edges, a green box-model overlay (padding + flex/grid gaps),
	// and an FF tooltip with the tag, selector, display, size, padding, and margin.
	// Controls measure whole: hovering a button's label or icon row reads the
	// button (its padding, its gap), with the label lending its type metrics.
	// Only the content region captures the pointer, so the toggles stay clickable
	// and the component underneath is frozen while you inspect it. Portalled
	// menus/listboxes the demo holds open are inspectable like any in-frame
	// element wherever they overlap the content region.
	// ---------------------------------------------------------------------------
	// Svelte: the frame and content are passed as getters for the elements, and a custom
	// tooltip is a snippet that takes the raw measurements. The measuring lives in
	// inspect-overlay.ts.
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { spring } from '#lib/springs.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { motion, motionStyle, presence } from '#lib/motion/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { ACCENT_VAR } from '#lib/accent.js';
	import {
		RULER_LEFT,
		RULER_TOP,
		hitInContent,
		measureTarget,
		rulerTicks,
		snapToControl,
		type Box,
		type InspectRaw,
		type Target,
	} from './inspect-overlay.js';

	let {
		frame,
		content,
		renderTooltip,
		rulers = true,
	}: {
		frame: () => HTMLElement | null | undefined;
		content: () => HTMLElement | null | undefined;
		/** Replaces the default tag/box/font tooltip with custom content built
		 *  from the raw measurements — e.g. the token readout on /docs/sizes. */
		renderTooltip?: Snippet<[InspectRaw]>;
		/** Draw the top/left pixel rulers. Off for full-bleed previews, where the
		 *  demo reaches the frame edges and the rulers would draw over (or be
		 *  masked by) its chrome — the crosshair, box model, and tooltip remain. */
		rulers?: boolean;
	} = $props();

	// The rulers, guides and bands follow the site accent (right panel >
	// Accent). SVG attributes can't read var(), so the rulers set it as their
	// CSS color and draw with currentColor.
	const ACCENT = ACCENT_VAR;
	const GREEN = 'rgba(153, 255, 201, 0.35)'; // #99FFC9, subtle
	const GREEN_LINE = 'rgba(83, 214, 145, 0.9)';
	const CONTENT_FILL = 'color-mix(in oklab, var(--fluid-accent, #6B97FF) 20%, transparent)';
	/** The ruler band under the target, as an opacity of the accent. */
	const BAND_OPACITY = 0.16;

	let size = $state({ w: 0, h: 0 });
	let capture = $state<Box | null>(null);
	let comp = $state<Box | null>(null);
	let target = $state<Target | null>(null);
	let raf = 0;

	// Track the frame's interior size (for the ruler span) and where the content
	// region sits within it (so only that region captures the pointer).
	$effect(() => {
		const frameEl = frame();
		const contentEl = content();
		if (!frameEl || !contentEl) return;
		const measure = () => {
			const fRect = frameEl.getBoundingClientRect();
			const iLeft = fRect.left + frameEl.clientLeft;
			const iTop = fRect.top + frameEl.clientTop;
			const cRect = contentEl.getBoundingClientRect();
			size = { w: frameEl.clientWidth, h: frameEl.clientHeight };
			capture = {
				left: cRect.left - iLeft,
				top: cRect.top - iTop,
				width: cRect.width,
				height: cRect.height,
			};
			// The rendered component (the content region's first child) anchors the
			// ruler's 0,0 and defines where numbers show vs. where the ruler dims.
			const compEl = contentEl.firstElementChild as HTMLElement | null;
			const rRect = compEl ? compEl.getBoundingClientRect() : cRect;
			comp = {
				left: rRect.left - iLeft,
				top: rRect.top - iTop,
				width: rRect.width,
				height: rRect.height,
			};
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(frameEl);
		ro.observe(contentEl);
		const compEl = contentEl.firstElementChild;
		if (compEl) ro.observe(compEl);
		return () => ro.disconnect();
	});

	// The element currently being measured, so a re-layout (e.g. the S size
	// toggle) can refresh its numbers in place even if it slid out from under
	// the frozen cursor.
	let lastEl: HTMLElement | null = null;
	// The part under the cursor inside it (a label span), for type metrics.
	let lastPart: HTMLElement | null = null;
	const livePart = (el: HTMLElement) =>
		lastPart && lastPart.isConnected && el.contains(lastPart) ? lastPart : el;
	// Re-measure when the inspected element itself resizes — a demo-local step
	// toggle re-lays-out the content without any site-level signal, and the
	// cursor may be parked (keyboard-driven toggle) with no mousemove coming.
	let targetRo: ResizeObserver | null = null;
	const getTargetRo = () => {
		if (targetRo === null && typeof ResizeObserver !== 'undefined') {
			targetRo = new ResizeObserver(() =>
				requestAnimationFrame(() => {
					if (lastEl && lastEl.isConnected) measureEl(lastEl, livePart(lastEl));
				}),
			);
		}
		return targetRo;
	};

	function measureEl(el: HTMLElement, part: HTMLElement = el) {
		const frameEl = frame();
		if (!frameEl) return;
		if (lastEl !== el) {
			targetRo?.disconnect();
			getTargetRo()?.observe(el);
		}
		lastEl = el;
		lastPart = part;
		target = measureTarget(frameEl, el, part);
	}

	function compute(clientX: number, clientY: number) {
		const contentEl = content();
		if (!contentEl) return;
		const el = hitInContent(contentEl, clientX, clientY);
		if (!el) {
			lastEl = null;
			lastPart = null;
			target = null;
			return;
		}
		measureEl(snapToControl(el, contentEl), el);
	}

	// Last cursor position over the capture region, so measurements can refresh
	// without the cursor moving (e.g. the S size toggle re-laying-out the demo).
	let lastPos: { x: number; y: number } | null = null;

	const onMove = (e: MouseEvent) => {
		const { clientX, clientY } = e;
		lastPos = { x: clientX, y: clientY };
		cancelAnimationFrame(raf);
		raf = requestAnimationFrame(() => compute(clientX, clientY));
	};

	const clear = () => {
		cancelAnimationFrame(raf);
		lastPos = null;
		lastEl = null;
		lastPart = null;
		targetRo?.disconnect();
		target = null;
	};

	$effect(() => () => {
		cancelAnimationFrame(raf);
		targetRo?.disconnect();
		targetRo = null;
	});

	// Re-measure in place when the size step flips: the demo re-lays-out without
	// a mousemove, so the inspected element's numbers go stale. Prefer refreshing
	// the element itself (it usually slides out from under the frozen cursor when
	// the page above it reflows); fall back to whatever is under the cursor now.
	// Double-rAF lets the new layout settle first.
	const sizeVariant = useSizeVariant();
	$effect(() => {
		sizeVariant();
		if (!lastEl && !lastPos) return;
		const id = requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				if (lastEl && lastEl.isConnected) measureEl(lastEl, livePart(lastEl));
				else if (lastPos) compute(lastPos.x, lastPos.y);
			}),
		);
		return () => cancelAnimationFrame(id);
	});

	// The rulers overlay the content instead of reserving a gutter, so the demo
	// never shifts when Inspect toggles. Each ruler occupies the first strip of
	// the content region: the top ruler over [capTop, topStripEnd], the left
	// ruler over [capLeft, leftStripEnd]. The top ruler's ticks still tuck up
	// under the fixed header (masked by its z-40 background). The strip ends are
	// where the other ruler's band starts — used to clear the shared corner.
	const capTop = $derived(capture?.top ?? 0);
	const capLeft = $derived(capture?.left ?? 0);
	const topStripEnd = $derived(capTop + RULER_TOP);
	const leftStripEnd = $derived(capLeft + RULER_LEFT);

	const xTicks = $derived(rulerTicks(comp?.left ?? 0, comp?.width ?? 0, size.w, !!comp));
	const yTicks = $derived(rulerTicks(comp?.top ?? 0, comp?.height ?? 0, size.h, !!comp));
	const fadeIn = () => ({
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		transition: spring.moderate,
	});
	const fadeOut = { exit: { opacity: 0, transition: spring.moderate.exit } };
	const slideY = () => ({ initial: { y: -4 }, animate: { y: 0 }, transition: spring.moderate });
	const slideX = () => ({ initial: { x: -4 }, animate: { x: 0 }, transition: spring.moderate });
</script>

<!-- Ruler layer — BELOW the demo content (z-10): an opaque demo masks the
     ticks and numbers, and portalled popups cover them too — only the
     crosshair layer below rides above those. Full-bleed previews opt out
     of rulers entirely with `rulers={false}`. -->
{#if rulers}
	<div
		data-inspect-ui
		class="absolute inset-0 z-10 pointer-events-none overflow-hidden"
		style={motionStyle(fadeIn)}
		{@attach motion(fadeIn)}
		out:presence={fadeOut}
	>
		<!-- Top ruler — sits in the gutter just below the header. The ticks run up
		     past the top of the gutter (negative y) so they tuck under the opaque
		     header (z-40); the numbers sit below the ticks with ~2px of breathing
		     room above them. overflow:visible lets the ticks bleed under. -->
		<div
			class="absolute inset-0"
			style={motionStyle(slideY)}
			{@attach motion(slideY)}
			out:presence={{ exit: { y: -4, transition: spring.moderate.exit } }}
		>
			<svg
				width={size.w}
				height={RULER_TOP}
				class="absolute left-0"
				style:top="{capTop}px"
				style:overflow="visible"
				style:color={ACCENT}
			>
				{#if target}
					<rect
						x={Math.max(target.left, leftStripEnd)}
						y={0}
						width={target.width - Math.max(0, leftStripEnd - target.left)}
						height={RULER_TOP}
						fill="currentColor"
						fill-opacity={BAND_OPACITY}
					/>
				{/if}
				{#each xTicks.filter((t) => t.pos >= leftStripEnd) as t (t.pos)}
					<line
						x1={t.pos}
						y1={-6}
						x2={t.pos}
						y2={6}
						stroke="currentColor"
						stroke-width={1}
						opacity={t.inComp ? (t.labeled ? 0.9 : 0.45) : 0.16}
					/>
				{/each}
				{#each xTicks.filter((t) => t.labeled && t.pos >= leftStripEnd) as t (t.pos)}
					<text
						x={t.pos}
						y={16}
						font-size={9}
						fill="currentColor"
						font-family="monospace"
						text-anchor="middle"
					>
						{t.value}
					</text>
				{/each}
			</svg>
		</div>

		<!-- Left ruler — ticks sit on the outer (left) edge; the rotated numbers
		     sit on the inner (right) edge next to the content, mirroring the top
		     ruler where the numbers face the content. -->
		<div
			class="absolute inset-0"
			style={motionStyle(slideX)}
			{@attach motion(slideX)}
			out:presence={{ exit: { x: -4, transition: spring.moderate.exit } }}
		>
			<svg
				width={RULER_LEFT}
				height={size.h}
				class="absolute top-0"
				style:left="{capLeft}px"
				style:overflow="visible"
				style:color={ACCENT}
			>
				{#if target}
					<rect
						x={0}
						y={Math.max(target.top, topStripEnd)}
						width={RULER_LEFT}
						height={target.height - Math.max(0, topStripEnd - target.top)}
						fill="currentColor"
						fill-opacity={BAND_OPACITY}
					/>
				{/if}
				{#each yTicks.filter((t) => t.pos >= topStripEnd) as t (t.pos)}
					<line
						x1={0}
						y1={t.pos}
						x2={6}
						y2={t.pos}
						stroke="currentColor"
						stroke-width={1}
						opacity={t.inComp ? (t.labeled ? 0.9 : 0.45) : 0.16}
					/>
				{/each}
				{#each yTicks.filter((t) => t.labeled && t.pos >= topStripEnd) as t (t.pos)}
					<text
						x={16}
						y={t.pos}
						font-size={9}
						fill="currentColor"
						font-family="monospace"
						text-anchor="middle"
						dominant-baseline="middle"
						transform="rotate(-90 16 {t.pos})"
					>
						{t.value}
					</text>
				{/each}
			</svg>
		</div>
	</div>
{/if}

<!-- Crosshair layer — ABOVE portalled popups (z-[60] vs their z-50): a
     dropdown held open through the Inspect toggle gets the hover guides
     and box-model strips drawn over it, not clipped under it. The preview
     header sits higher (z-[70]) so guides still tuck under its opaque
     background, and the info tooltip clears the header at z-[80]. -->
<div
	data-inspect-ui
	class="absolute inset-0 z-[60] pointer-events-none overflow-hidden"
	style={motionStyle(fadeIn)}
	{@attach motion(fadeIn)}
	out:presence={fadeOut}
>
	<!-- Pointer-capturing region — only over the content, so the header
	     toggles stay clickable and the component underneath is frozen. -->
	{#if capture}
		<div
			role="presentation"
			class="absolute pointer-events-auto cursor-crosshair"
			style:left="{capture.left}px"
			style:top="{capture.top}px"
			style:width="{capture.width}px"
			style:height="{capture.height}px"
			onmousemove={onMove}
			onmouseleave={clear}
		></div>
	{/if}

	<!-- Box-model overlay for the hovered element. -->
	{#if target}
		<div
			class="absolute"
			style:left="{target.content.left}px"
			style:top="{target.content.top}px"
			style:width="{target.content.width}px"
			style:height="{target.content.height}px"
			style:background={CONTENT_FILL}
		></div>
		{#each target.padStrips as s, i (`p${i}`)}
			<div
				class="absolute flex items-center justify-center"
				style:left="{s.left}px"
				style:top="{s.top}px"
				style:width="{s.width}px"
				style:height="{s.height}px"
				style:background={GREEN}
			>
				<span
					class="text-[9px] font-mono leading-none text-foreground"
					style:font-variation-settings={fontWeights.semibold}
				>
					{s.label}
				</span>
			</div>
		{/each}
		{#each target.gapStrips as s, i (`g${i}`)}
			<div
				class="absolute flex items-center justify-center"
				style:left="{s.left}px"
				style:top="{s.top}px"
				style:width="{s.width}px"
				style:height="{s.height}px"
				style:background={GREEN}
				style:outline="1px dashed {GREEN_LINE}"
				style:outline-offset="-1px"
			>
				<span
					class="text-[9px] font-mono leading-none text-foreground"
					style:font-variation-settings={fontWeights.semibold}
				>
					{s.label}
				</span>
			</div>
		{/each}
		<!-- Crosshair guides at the four box edges -->
		{#each [target.left, target.left + target.width] as x, i (`vx${i}`)}
			<div
				class="absolute top-0 bottom-0"
				style:left="{x}px"
				style:width="1px"
				style:background={ACCENT}
				style:opacity="0.55"
			></div>
		{/each}
		{#each [target.top, target.top + target.height] as y, i (`hy${i}`)}
			<div
				class="absolute left-0 right-0"
				style:top="{y}px"
				style:height="1px"
				style:background={ACCENT}
				style:opacity="0.55"
			></div>
		{/each}
	{/if}

	<!-- Info tooltip — the FF Tooltip, anchored to the hovered element. -->
	{#if target}
		{@const t = target}
		<Tooltip
			forceOpen
			side="top"
			sideOffset={8}
			content={tooltipContent}
			class="!px-3.5 !py-4 max-w-[240px]"
			contentClassName="z-[80]"
		>
			{#snippet children(tooltipProps)}
				<div
					{...tooltipProps}
					class="absolute"
					style:left="{t.left}px"
					style:top="{t.top}px"
					style:width="{Math.max(1, t.width)}px"
					style:height="{Math.max(1, t.height)}px"
				></div>
			{/snippet}
		</Tooltip>
	{/if}
</div>

{#snippet tooltipContent()}
	{#if target}
		{#if renderTooltip}
			{@render renderTooltip(target.raw)}
		{:else}
			<div class="font-mono text-[11px] leading-4 normal-case tracking-normal">
				<div style:font-variation-settings={fontWeights.semibold}>{target.anchor}</div>
				<div>{target.meta}</div>
				<div>padding {target.padding} · margin {target.margin}</div>
				{#if target.gap}<div>gap {target.gap}</div>{/if}
				{#if target.font}
					<div>font {target.font.size}</div>
					<div>{target.font.family} · {target.font.weight}</div>
					<div>tracking {target.font.tracking} · {target.font.color}</div>
				{/if}
			</div>
		{/if}
	{/if}
{/snippet}
