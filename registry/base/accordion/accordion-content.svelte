<!-- Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ 033f95e7 (AccordionContent) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Accordion as AccordionPrimitive } from '@mattpilott/base-ui-svelte/accordion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { omit } from '#lib/omit.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		motion,
		inlineStyle,
		motionStyle,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import {
		useAccordionGroup,
		useAccordionItemContext,
		type AccordionContentProps,
	} from './accordion.js';

	let {
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: AccordionContentProps = $props();

	const groupCtx = useAccordionGroup();
	const item = useAccordionItemContext();
	const isOpen = $derived(item.isOpen);
	const sizeClasses = useSize();
	// Read here rather than relying on a MotionConfig the consumer may not
	// have: height is a positional value, so framer would otherwise animate
	// it for a reduced-motion user in any app that installs this component.
	const reduceMotion = $derived.by(useReducedMotion());

	// The open height is animated to a self-measured LAYOUT pixel value, not
	// `height: "auto"`: framer resolves an "auto" target by measuring the
	// element's *visual* (transformed) size, so under a scaled ancestor
	// (e.g. /demo's 1.7x card) the animation overshoots to scale× the real
	// height and snaps back when the final "auto" lands — a visible height
	// reduction at the end of every open. offsetHeight and ResizeObserver
	// are transform-immune.
	let innerRef: HTMLDivElement | null = null;
	let contentHeight = $state<number | null>(null);
	// Height springs only when THIS panel toggles. When contentHeight
	// changes underneath it instead — anything collapsible nested inside
	// the panel, another accordion included — it must snap: a spring
	// re-targeted every frame chases the child's own animation, lands
	// after it, and drags everything below the item along late. Same rule
	// as SidebarGroup / SidebarMenuSub; see motion-guidelines.md.
	// Items open at mount render `initial: "auto"` and receive their first
	// pixel target a commit later. That hand-off is not a toggle, so it
	// snaps too — it must: framer would measure a spring's numeric start
	// visually (scaled) and play a shrink. Items that open later spring.
	let prevOpen = untrack(() => isOpen);
	let toggling = $state(false);
	// Svelte: upstream's first open of a panel that has never been measured (closed at mount,
	// so display:none when it measured) lands its height in one frame while the opacity still
	// fades; framer gets the measured target only after the toggle's animation has started.
	// Later opens spring. Kept for parity: the height snaps on that first open here too.
	let firstOpen = $state(false);
	$effect.pre(() => {
		const next = isOpen;
		untrack(() => {
			if (prevOpen !== next) {
				prevOpen = next;
				toggling = true;
				firstOpen = next && contentHeight === null;
			}
		});
	});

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
	// Svelte: $effect, which runs after the DOM update as useLayoutEffect does, so the panel
	// is already un-hidden when it measures.
	$effect(() => {
		if (isOpen && innerRef && innerRef.offsetHeight > 0) {
			contentHeight = innerRef.offsetHeight;
		}
	});

	// Whether the Motion height exit animation has fully finished.
	// Base UI's Panel would apply `hidden` the moment a controlled item
	// closes (useCollapsibleRoot sets `mounted = false` in a layout effect
	// when no CSS transition/animation is detected on the panel element, and
	// useCollapsiblePanel derives `hidden = !open && !mounted`) — which is
	// `display: none` and would freeze the exit animation mid-flight. So we
	// take over the `hidden` attribute below and only apply it once the exit
	// has actually completed.
	let exitComplete = $state(untrack(() => !isOpen));
	// Reset before the DOM updates so the panel is un-hidden before the
	// opening animation's first paint.
	$effect.pre(() => {
		if (isOpen && exitComplete) exitComplete = false;
	});
	const panelMotion = (): MotionProps => ({
		initial: { height: isOpen ? 'auto' : 0 },
		// Svelte: an open panel waits for its measured height before it
		// targets one, so the first target is the snap to it.
		animate:
			isOpen && contentHeight === null
				? undefined
				: { height: isOpen ? (contentHeight ?? 0) : 0, opacity: isOpen ? 1 : 0 },
		// spring.fast lands with the trigger's chevron, and its
		// bounce: 0 keeps pure height from overshooting its content.
		// A close is a decision already made, so it takes the quicker
		// exit tier — the target flip has no `exit` prop to carry it.
		// Opacity runs ahead of the height on its own timing: the
		// body dissolves rather than being sliced by the clip edge,
		// which is what stops the rows below reading as shoved.
		transition:
			reduceMotion || !toggling
				? { duration: 0 }
				: isOpen
					? firstOpen
						? { ...spring.fast, height: { duration: 0 }, opacity: { duration: 0.06 } }
						: { ...spring.fast, opacity: { duration: 0.06 } }
					: { ...spring.fast.exit, opacity: { duration: 0.04 } },
		onUpdate: () => {
			groupCtx?.remeasure();
		},
		onAnimationComplete: () => {
			toggling = false;
			groupCtx?.remeasure();
			if (!isOpen) exitComplete = true;
		},
	});
	// Svelte: the server's first frame, made once (PORTING.md, Motion); later changes to the
	// caller's `style` go through inlineStyle.
	const panelMotionStyle = motionStyle(panelMotion, () => props.style as string | undefined);
</script>

<!-- Render through `<AccordionPrimitive.Panel keepMounted>` so the panel
     element persists through the exit animation and the trigger ↔ panel
     ARIA contract stays intact: the panel carries `role="region"`,
     `aria-labelledby` and the id that the Trigger's `aria-controls` points
     to. The Motion height animation lives one level down inside the
     persistent panel element and flips its target with `isOpen` (content
     stays mounted so it can be measured). -->
<AccordionPrimitive.Panel keepMounted>
	{#snippet render(panelProps)}
		{@const restPanel = omit(panelProps as HTMLAttributes<HTMLDivElement>, [
			// Applied too early for our exit animation (see above); we
			// control the attribute ourselves.
			'hidden',
			// Only carries the --accordion-panel-height/width vars, which
			// stay 'auto' since Base UI never measures JS-driven
			// animations; dropped for parity with the Root/Item render
			// props above.
			'style',
			// Svelte: the snippet draws its own content.
			'children',
		])}
		<div {...restPanel} hidden={!isOpen && exitComplete}>
			<div
				bind:this={ref}
				class={cn('overflow-hidden', className)}
				{@attach motion(panelMotion)}
				{...props}
				style={panelMotionStyle}
				{@attach inlineStyle(() => props.style as string | undefined)}
			>
				<div
					{@attach measureRef}
					class={cn(
						'pt-1 text-muted-foreground',
						sizeClasses.px,
						sizeClasses.text,
						sizeClasses.variant === 'compact' ? 'pb-2.5' : 'pb-3',
					)}
				>
					{@render children()}
				</div>
			</div>
		</div>
	{/snippet}
</AccordionPrimitive.Panel>
