<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 6c7bfa59 (TrimChip) -->
<script lang="ts" module>
	// Measured at 13px on a 20px line: the line box reaches 5.3px past the
	// capitals and 5.3px past the baseline (Inter's two are equal), so 8px of
	// padding reads as 13px. Trimmed, the box stops at the capitals and the
	// baseline, and 8px reads as 8px.
	const TRIM = '[text-box:trim-both_cap_alphabetic]';
	const CHIP_LABEL = 'Draft saved';
	/** Inter's cap height in ems, from the font's OS/2 table (1490 / 2048). */
	const INTER_CAP_HEIGHT = 1490 / 2048;
</script>

<script lang="ts">
	/** A chip with 8px of padding on every side. Blue lines mark its label's
	 *  capitals and baseline; what the line box adds past them is tinted red. */
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { typeClass } from '#lib/type-scale.js';

	let { trimmed, onAbove }: { trimmed: boolean; onAbove: (px: number) => void } = $props();

	const shape = useShape();
	let chipRef = $state<HTMLDivElement | null>(null);
	let labelRef = $state<HTMLSpanElement | null>(null);
	// An empty inline block on the label's baseline: its bottom is the baseline.
	let baselineRef = $state<HTMLSpanElement | null>(null);
	// In px from the chip: the label's box, its capitals' top, and its baseline.
	let marks = $state<{
		left: number;
		width: number;
		top: number;
		bottom: number;
		cap: number;
		base: number;
	} | null>(null);

	$effect(() => {
		const chip = chipRef;
		if (!chip) return;
		let cancelled = false;
		const measure = () => {
			const label = labelRef;
			const baseline = baselineRef;
			if (cancelled || !label || !baseline) return;
			const c = chip.getBoundingClientRect();
			const l = label.getBoundingClientRect();
			const base = baseline.getBoundingClientRect().bottom - c.top;
			const cap = base - parseFloat(getComputedStyle(label).fontSize) * INTER_CAP_HEIGHT;
			marks = {
				left: l.left - c.left,
				width: l.width,
				top: l.top - c.top,
				bottom: l.bottom - c.top,
				cap,
				base,
			};
			onAbove(cap);
		};
		// Metrics are only right once Inter has loaded.
		void document.fonts.ready.then(measure);
		const ro = new ResizeObserver(measure);
		ro.observe(chip);
		return () => {
			cancelled = true;
			ro.disconnect();
		};
	});
</script>

<div
	bind:this={chipRef}
	class={cn(
		'relative inline-flex bg-[var(--tint)] p-2 text-foreground',
		shape.bg,
		typeClass('body'),
	)}
>
	{#if marks && marks.cap - marks.top >= 0.5}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute bg-[#F2555A]/45"
			style:left="{marks.left}px"
			style:width="{marks.width}px"
			style:top="{marks.top}px"
			style:height="{marks.cap - marks.top}px"
		></span>
	{/if}
	{#if marks && marks.bottom - marks.base >= 0.5}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute bg-[#F2555A]/45"
			style:left="{marks.left}px"
			style:width="{marks.width}px"
			style:top="{marks.base}px"
			style:height="{marks.bottom - marks.base}px"
		></span>
	{/if}
	<!-- text-box needs a block container: the label is a flex item. -->
	<span bind:this={labelRef} class={cn('relative z-10 whitespace-nowrap', trimmed && TRIM)}>
		<span bind:this={baselineRef} aria-hidden="true" class="inline-block h-0 w-0 align-baseline"
		></span>{CHIP_LABEL}
	</span>
	{#if marks}
		{#each [marks.cap, marks.base] as y, i (i)}
			<span
				aria-hidden="true"
				class="pointer-events-none absolute inset-x-0 z-20 h-px -translate-y-1/2 bg-[var(--fluid-accent,#6B97FF)]"
				style:top="{y}px"
			></span>
		{/each}
	{/if}
</div>
