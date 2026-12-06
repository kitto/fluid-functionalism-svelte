<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (ResizeHandle) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { MIN_COLUMN_WIDTH, RESIZE_STEP } from './data-table.svelte.js';

	interface ResizeHandleProps {
		label: string;
		width: number;
		resizing: boolean;
		onStart: (event: MouseEvent | TouchEvent) => void;
		onReset: () => void;
		onStep: (delta: number, handle: HTMLElement) => void;
	}

	/** An 8px grab strip over the header's right edge, its full height, showing a 1px rule on
	 *  hover, focus and drag. A separator, so keyboard users can size it too. */
	let { label, width, resizing, onStart, onReset, onStep }: ResizeHandleProps = $props();
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (a focusable separator: keyboard users size the column with ← / →) -->
<div
	role="separator"
	aria-orientation="vertical"
	aria-label="Resize {label}"
	aria-valuenow={Math.round(width)}
	aria-valuemin={MIN_COLUMN_WIDTH}
	tabindex={0}
	data-resize-handle=""
	data-resizing={resizing || undefined}
	onmousedown={onStart}
	ontouchstart={onStart}
	ondblclick={onReset}
	onclick={(e) => e.stopPropagation()}
	onkeydown={(e) => {
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		// Plain arrows only: Alt + arrow belongs to the header (it moves the
		// column), and ⌘ / Ctrl / Shift stay with the browser and the OS.
		if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		// Handled here, so the header's own keys don't see it too.
		e.stopPropagation();
		onStep(e.key === 'ArrowLeft' ? -RESIZE_STEP : RESIZE_STEP, e.currentTarget);
	}}
	class="group/resize absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none select-none outline-none in-[th:last-child]:right-0"
>
	<!-- Centered on the column's right edge, 4px to each side. The last
	     column's stays inside it, its line at the very edge: hanging 4px
	     past the table, it gave a table that fits its box 4px of sideways
	     scroll. -->
	<span
		class={cn(
			// On a whole pixel, the last one of the column it sizes: centered
			// with a half-pixel shift, it was smeared across two.
			'absolute inset-y-0 left-[3px] w-px transition-colors duration-80',
			'in-[th:last-child]:left-auto in-[th:last-child]:right-0',
			'bg-transparent group-hover/resize:bg-[var(--fluid-accent,#6B97FF)] group-focus-visible/resize:bg-[var(--focus-ring,#6B97FF)] group-data-resizing/resize:bg-[var(--fluid-accent,#6B97FF)]',
		)}
	></span>
</div>
