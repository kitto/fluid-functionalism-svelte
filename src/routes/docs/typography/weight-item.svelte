<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 033f95e7 (WeightItem) -->
<script lang="ts">
	/** One menu item that behaves like a sidebar row: a hover background under
	 *  the pointer, and a click that sets the active background and turns the
	 *  label semibold. The blue line marks the unselected width; whatever runs
	 *  past it is tinted red. */
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { typeClass } from '#lib/type-scale.js';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import type { ItemRect } from '#lib/hooks/use-fluid-hover.svelte.js';
	import FakeCursor from '#lib/docs/fake-cursor.svelte';
	import { CURSOR_X, MENU_LABEL } from './weight-script.js';

	let {
		settings,
		selected,
		onToggle,
		cursor,
		onDelta,
	}: {
		settings: readonly [unselected: string, selected: string];
		selected: boolean;
		onToggle: () => void;
		/** The scripted pointer while it plays, and whether it's over the item. */
		cursor: { y: number; over: boolean } | null;
		onDelta: (px: number) => void;
	} = $props();

	const shape = useShape();
	let frameRef = $state<HTMLDivElement | null>(null);
	let rowRef = $state<HTMLDivElement | null>(null);
	let labelRef = $state<HTMLSpanElement | null>(null);
	// The label at both weights, out of sight, so the line and the tint know
	// both widths whichever one shows.
	const sizers: (HTMLSpanElement | null)[] = [null, null];
	// In px from the frame: the unselected label's right edge, how far past it
	// the selected label runs, the label's box, and the item's own box.
	let marks = $state<{
		edge: number;
		over: number;
		top: number;
		height: number;
		row: ItemRect;
	} | null>(null);
	// A real pointer over the item, and its visit: each visit fades the hover
	// in where it lands, as fluid hover does.
	let pointerOver = $state(false);
	let visit = $state(0);

	$effect(() => {
		const frameEl = frameRef;
		if (!frameEl) return;
		let cancelled = false;
		const measure = () => {
			const row = rowRef;
			const label = labelRef;
			const [off, on] = sizers.map((el) => el?.getBoundingClientRect().width);
			if (cancelled || !row || !label || off === undefined || on === undefined) return;
			const f = frameEl.getBoundingClientRect();
			const l = label.getBoundingClientRect();
			marks = {
				edge: l.left - f.left + off,
				over: on - off,
				top: l.top - f.top,
				height: l.height,
				row: {
					top: row.offsetTop,
					left: row.offsetLeft,
					width: row.offsetWidth,
					height: row.offsetHeight,
				},
			};
			onDelta(on - off);
		};
		// Widths are only right once Inter has loaded.
		void document.fonts.ready.then(measure);
		const ro = new ResizeObserver(measure);
		ro.observe(frameEl);
		return () => {
			cancelled = true;
			ro.disconnect();
		};
	});

	const hovered = $derived(cursor ? cursor.over : pointerOver);
	const on = $derived(selected ? 1 : 0);
	const sizer = (i: number) => (el: HTMLSpanElement) => {
		sizers[i] = el;
		return () => {
			if (sizers[i] === el) sizers[i] = null;
		};
	};
	const marksMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		transition: { duration: 0.08 },
	});
</script>

<div bind:this={frameRef} role="presentation" class="relative p-1" onmouseenter={() => visit++}>
	<!-- The active background, in on the click. -->
	{#if selected && marks}
		<div
			aria-hidden="true"
			class={cn('pointer-events-none absolute bg-active', shape.bg)}
			style:left="{marks.row.left}px"
			style:top="{marks.row.top}px"
			style:width="{marks.row.width}px"
			style:height="{marks.row.height}px"
			style={motionStyle(marksMotion)}
			{@attach motion(marksMotion)}
			out:presence={{ exit: { opacity: 0, transition: { duration: 0.08 } } }}
		></div>
	{/if}
	<FluidHoverHighlight
		rect={marks && hovered ? marks.row : null}
		session={visit}
		class={shape.bg}
	/>
	{#if marks}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute inset-y-2 z-20 w-px bg-[var(--fluid-accent,#6B97FF)]"
			style:left="{marks.edge}px"
		></span>
	{/if}
	<!-- What spills past the line, tinted over the selected label's end. -->
	{#if marks && selected && marks.over >= 0.5}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute z-20 bg-[#F2555A]/45"
			style:left="{marks.edge}px"
			style:width="{marks.over}px"
			style:top="{marks.top - 3}px"
			style:height="{marks.height + 6}px"
		></span>
	{/if}
	<div
		bind:this={rowRef}
		role="presentation"
		onmouseenter={() => (pointerOver = true)}
		onmouseleave={() => (pointerOver = false)}
		onclick={onToggle}
		class={cn('relative z-10 flex h-9 cursor-pointer items-center gap-2 px-2', typeClass('body'))}
	>
		<span
			bind:this={labelRef}
			class={cn(
				'whitespace-nowrap transition-[color,font-variation-settings] duration-80',
				selected || hovered ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={settings[on]}
		>
			{MENU_LABEL}
		</span>
	</div>
	{#each settings as setting, i (i)}
		<span
			{@attach sizer(i)}
			aria-hidden="true"
			class={cn('invisible absolute left-0 top-0 whitespace-nowrap', typeClass('body'))}
			style:font-variation-settings={setting}
		>
			{MENU_LABEL}
		</span>
	{/each}
	{#if cursor}
		<FakeCursor x={CURSOR_X} y={cursor.y} />
	{/if}
</div>
