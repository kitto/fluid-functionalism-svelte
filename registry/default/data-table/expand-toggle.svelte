<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (ExpandToggle) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';

	/** The chevron that opens a row's sub-rows. Not a tab stop: from the row,
	 *  → opens and ← closes. Turns a quarter on spring.fast. */
	let {
		expanded,
		count,
		sharp,
		onToggle,
	}: {
		expanded: boolean;
		/** How many sub-rows it opens: the tooltip names the next click with
		 *  it, as the select-all box does with its rows. */
		count: number;
		sharp: boolean;
		onToggle: () => void;
	} = $props();
	const icons = useIcons();
	const Chevron = $derived(icons['chevron-right']);
	const action = $derived(expanded ? 'Collapse' : 'Expand');
	const chevronMotion = (): MotionProps => ({
		initial: false,
		animate: { transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)' },
		transition: {
			type: 'tween',
			ease: [0.22, 1, 0.36, 1],
			duration: spring.moderate.duration,
		},
	});
</script>

<Tooltip content="{action} {count}" side="top" hoverable={false}>
	{#snippet children(props)}
		<button
			{...props}
			type="button"
			tabindex={-1}
			aria-expanded={expanded}
			aria-label="{action} {count} {count === 1 ? 'sub-row' : 'sub-rows'}"
			onclick={(e) => {
				(props.onclick as ((e: MouseEvent) => void) | undefined)?.(e);
				e.stopPropagation();
				onToggle();
			}}
			class={cn(
				// 24px, a small ghost icon button (its hover fill and color, the
				// 14px chevron), so it reads and hits like a button; above an
				// editor's reach.
				'relative z-[1] flex size-6 shrink-0 items-center justify-center text-muted-foreground outline-none',
				'transition-colors duration-80 hover:bg-hover hover:text-foreground',
				sharp ? 'rounded-[1px]' : 'rounded-[4px]',
			)}
		>
			<!-- A quarter turn over the moderate tier's 160ms, ease-out, as a
			     transform string so it runs as a browser animation off the main
			     thread: opening a row inserts its sub-rows in the same frame, and
			     a JS-driven rotate stalled through it and jumped (0, 17, 67°). A
			     tween, not the spring, so it lands on time instead of creeping
			     the last degrees. -->
			<span class="flex" style={motionStyle(chevronMotion)} {@attach motion(chevronMotion)}>
				<Chevron size={14} strokeWidth={1.75} />
			</span>
		</button>
	{/snippet}
</Tooltip>
