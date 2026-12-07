<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (CollapsePanel) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Collapsible } from '@mattpilott/base-ui-svelte/collapsible';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { omit } from '#lib/omit.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import type { CollapsePanelProps } from './thinking-steps.js';

	/**
	 * Collapsible panel with a Motion height + spring animation.
	 *
	 * Base UI's Panel would apply `hidden` the moment a controlled collapsible
	 * closes (it can't observe the JS-driven exit animation), which is
	 * `display: none` and would freeze the exit mid-flight. So we render through
	 * `keepMounted` + `render`, strip Base UI's premature `hidden`, and only
	 * apply the attribute ourselves once the framer exit has actually completed.
	 * The persistent panel element keeps the trigger ↔ panel ARIA contract
	 * intact (the trigger's `aria-controls` id lives on it).
	 */
	let { open, children }: CollapsePanelProps = $props();

	const sizeClasses = useSize();
	const compactStep = $derived(sizeClasses.variant === 'compact');
	// The open height is animated to a self-measured LAYOUT pixel value, not
	// `height: "auto"`: framer resolves an "auto" target by measuring the
	// element's *visual* (transformed) size, so under a scaled ancestor
	// (e.g. /demo's 1.7x card) the animation overshoots to scale× the real
	// height and snaps back when the final "auto" lands. offsetHeight and
	// ResizeObserver are transform-immune. Same setup as the accordions.
	let innerRef: HTMLDivElement | null = null;
	let contentHeight = $state<number | null>(null);
	// Panels open at mount render `initial: "auto"` and receive their first
	// pixel target a commit later; that hand-off must SNAP (duration 0), not
	// spring. Panels that open later spring normally.
	// svelte-ignore state_referenced_locally
	let needsSnap = $state(open);

	function measureRef(el: HTMLDivElement) {
		innerRef = el;
		if (el.offsetHeight > 0) contentHeight = el.offsetHeight;
		const ro = new ResizeObserver(() => {
			// Ignore the 0 that fires while the panel is display:none.
			if (el.offsetHeight > 0) contentHeight = el.offsetHeight;
		});
		ro.observe(el);
		return () => {
			ro.disconnect();
			if (innerRef === el) innerRef = null;
		};
	}

	// Re-measure synchronously (pre-paint) when opening, so the spring's
	// target is the fresh layout height from its first frame.
	$effect.pre(() => {
		if (open && innerRef && innerRef.offsetHeight > 0) {
			contentHeight = innerRef.offsetHeight;
		}
	});

	// Cleared a frame after the first measured height commits: the hand-off
	// render keeps the snap, and height changes after it spring.
	$effect(() => {
		if (!needsSnap || contentHeight === null) return;
		const frame = requestAnimationFrame(() => (needsSnap = false));
		return () => cancelAnimationFrame(frame);
	});

	// svelte-ignore state_referenced_locally
	let exitComplete = $state(!open);
	// Reset before the DOM updates so the panel is un-hidden before the
	// opening animation's first paint.
	$effect.pre(() => {
		if (open && exitComplete) exitComplete = false;
	});
	const hidden = $derived(!open && exitComplete);
	const panelMotion = (): MotionProps => ({
		initial: { height: open ? 'auto' : 0 },
		// Svelte: an open panel waits for its measured height before it
		// targets one, so the first target is the snap to it.
		animate:
			open && contentHeight === null ? undefined : { height: open ? (contentHeight ?? 0) : 0 },
		// bounce: 0 — pure height looks better without overshoot.
		transition: needsSnap ? { duration: 0 } : { ...spring.moderate, bounce: 0 },
		onAnimationComplete: () => {
			if (!open) exitComplete = true;
		},
	});
</script>

<Collapsible.Panel keepMounted>
	{#snippet render(panelProps)}
		{@const restPanel = omit(panelProps as HTMLAttributes<HTMLDivElement>, [
			// Applied too early for our exit animation (see above); we
			// control the attribute ourselves.
			'hidden',
			// Only carries the --collapsible-panel-height/width vars, which
			// stay 'auto' since Base UI never measures JS-driven animations.
			'style',
			// Svelte: the snippet draws its own content.
			'children',
		])}
		<div {...restPanel} {hidden}>
			<div class="overflow-hidden" style={motionStyle(panelMotion)} {@attach motion(panelMotion)}>
				<div
					{@attach measureRef}
					class={cn(
						'px-3 pb-3 pt-1 text-muted-foreground',
						typeClass('body', compactStep ? 'compact' : 'default'),
					)}
				>
					{@render children()}
				</div>
			</div>
		</div>
	{/snippet}
</Collapsible.Panel>
