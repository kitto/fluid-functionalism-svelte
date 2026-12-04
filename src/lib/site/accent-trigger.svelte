<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (ColorPickerPopover trigger, ColorTile) -->
<script lang="ts">
	/**
	 * Svelte: the Accent row's control until ColorPicker is ported. It draws
	 * ColorPickerPopover's trigger as the right panel configures it (the name,
	 * then the color, no hex), and a click steps to the next preset, as the A
	 * key does, where upstream opens the picker on the presets and any color.
	 */
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { ACCENT_ORDER, accentLabel } from '#lib/accent.js';
	import { useAccent } from '#lib/docs/accent.svelte.js';

	let { class: triggerClassName }: { class?: string } = $props();

	const accent = useAccent();
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const tile = $derived(compact ? 16 : 20);
	// 8px checkerboard from one conic-gradient, behind the tile so a
	// translucent color reads as translucent.
	const CHECKER =
		'conic-gradient(var(--checker-a) 0 25%, var(--checker-b) 0 50%, var(--checker-a) 0 75%, var(--checker-b) 0)';

	function next() {
		const current = accent.custom ? null : accent.preset;
		accent.setPreset(
			current === null
				? ACCENT_ORDER[0]
				: ACCENT_ORDER[(ACCENT_ORDER.indexOf(current) + 1) % ACCENT_ORDER.length],
		);
	}
</script>

<div class="inline-flex">
	<button
		type="button"
		onclick={next}
		class={cn(
			'flex items-center border border-border bg-transparent hover:bg-hover data-[popup-open]:bg-active transition-colors duration-80 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] cursor-pointer',
			sizeClasses.gap,
			sizeClasses.control,
			compact ? 'px-1.5' : 'px-2',
			shape.input,
			triggerClassName,
		)}
		style:font-variation-settings={fontWeights.normal}
	>
		<span class={cn('text-muted-foreground px-1 select-none', sizeClasses.text)}>
			{accentLabel(accent.preset, accent.custom)}
		</span>
		<span
			class={cn('inline-block relative shrink-0 overflow-hidden', shape.bg)}
			style:width="{tile}px"
			style:height="{tile}px"
			style:background-image={CHECKER}
			style:background-size="8px 8px"
			style:box-shadow="inset 0 0 0 1px rgba(127,127,127,0.25)"
		>
			<span class="absolute inset-0" style:background-color={accent.hex}></span>
		</span>
	</button>
</div>
