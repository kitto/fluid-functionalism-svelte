<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ d26eb157 (CountRow) -->
<script lang="ts">
	/** A row whose count climbs. The blue line marks the narrowest count's
	 *  width; whatever runs past it is tinted red. */
	import { cn } from '#lib/utils.js';
	import { typeClass } from '#lib/type-scale.js';
	import { COUNT_FROM, COUNT_TO, countLabel } from './numbers.js';

	let {
		numeric,
		count,
		onDrift,
	}: {
		/** `normal-nums` or `tabular-nums`. */
		numeric: string;
		count: number;
		onDrift: (px: number) => void;
	} = $props();

	let frameRef = $state<HTMLDivElement | null>(null);
	let labelRef = $state<HTMLSpanElement | null>(null);
	// Takes every count's label in turn, out of sight, to measure it.
	let sizerRef = $state<HTMLSpanElement | null>(null);
	// In px from the frame: the label's left edge, every count's width, and
	// the label's box.
	let marks = $state<{ left: number; widths: number[]; top: number; height: number } | null>(null);

	$effect(() => {
		const frame = frameRef;
		if (!frame) return;
		let cancelled = false;
		const measure = () => {
			const label = labelRef;
			const sizer = sizerRef;
			if (cancelled || !label || !sizer) return;
			const widths: number[] = [];
			for (let n = COUNT_FROM; n <= COUNT_TO; n++) {
				sizer.textContent = countLabel(n);
				widths.push(sizer.getBoundingClientRect().width);
			}
			const f = frame.getBoundingClientRect();
			const l = label.getBoundingClientRect();
			marks = { left: l.left - f.left, widths, top: l.top - f.top, height: l.height };
			onDrift(Math.max(...widths) - Math.min(...widths));
		};
		// Widths are only right once Inter has loaded.
		void document.fonts.ready.then(measure);
		const ro = new ResizeObserver(measure);
		ro.observe(frame);
		return () => {
			cancelled = true;
			ro.disconnect();
		};
	});

	const rest = $derived(marks ? Math.min(...marks.widths) : 0);
	const over = $derived(marks ? marks.widths[count - COUNT_FROM] - rest : 0);
</script>

<div bind:this={frameRef} class={cn('relative p-1', numeric)}>
	{#if marks}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute inset-y-2 z-20 w-px bg-[var(--fluid-accent,#6B97FF)]"
			style:left="{marks.left + rest}px"
		></span>
	{/if}
	{#if marks && over >= 0.5}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute z-20 bg-[#F2555A]/45"
			style:left="{marks.left + rest}px"
			style:width="{over}px"
			style:top="{marks.top - 3}px"
			style:height="{marks.height + 6}px"
		></span>
	{/if}
	<div class={cn('flex h-9 items-center px-2', typeClass('body'))}>
		<span bind:this={labelRef} class="whitespace-nowrap text-foreground">
			{countLabel(count)}
		</span>
	</div>
	<span
		bind:this={sizerRef}
		aria-hidden="true"
		class={cn('invisible absolute left-0 top-0 whitespace-nowrap', typeClass('body'))}
	></span>
</div>
