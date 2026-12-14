<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ d26eb157 (SidebarShell) -->
<script lang="ts" module>
	// Literal map so Tailwind's scanner emits the utilities: for the standard
	// breakpoints the shell is also hidden by CSS, avoiding a pre-hydration flash
	// of the rail on small screens. Non-standard breakpoints fall back to a
	// JS-driven `hidden` in the shell (no dissolve, but never rail + drawer at
	// once).
	// Crossing the drawer breakpoint DISSOLVES the desktop rail instead of
	// snapping it away: opacity fades while `display` rides the same transition
	// with allow-discrete, so none applies only once the fade lands (and
	// @starting-style fades it back in when the window grows). Literal classes
	// per breakpoint — Tailwind's scanner can't see composed strings. The fade
	// classes only join after hydration: the server-rendered rail is there on
	// first paint and must not fade in with it (a bare duration is enough to fade
	// it, since transition-property starts at `all`).
	const BREAKPOINT_FADE_BASE =
		'transition-[opacity,display] ease-out [transition-behavior:allow-discrete] motion-reduce:transition-none';
	const BREAKPOINT_HIDDEN: Record<number, string> = {
		640: 'max-sm:hidden max-sm:opacity-0',
		768: 'max-md:hidden max-md:opacity-0',
		1024: 'max-lg:hidden max-lg:opacity-0',
		1280: 'max-xl:hidden max-xl:opacity-0',
	};
	const BREAKPOINT_FADE: Record<number, string> = {
		640: 'max-sm:duration-160 sm:duration-240 sm:starting:opacity-0',
		768: 'max-md:duration-160 md:duration-240 md:starting:opacity-0',
		1024: 'max-lg:duration-160 lg:duration-240 lg:starting:opacity-0',
		1280: 'max-xl:duration-160 xl:duration-240 xl:starting:opacity-0',
	};
</script>

<script lang="ts">
	// Internal: the expanded/collapsed desktop rail. An in-flow sticky column
	// animates its width (this is what reflows the inset) while the fixed-width
	// panel inside slides out under overflow clipping — container-relative, so
	// the whole sidebar works inside any bounded frame, not just the viewport.
	// Ships the resize/collapse rail handle on its inner edge by default.
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import {
		motion,
		inlineStyle,
		motionStyle,
		presence,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SurfaceProvider, useSurface } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import SidebarRail from './sidebar-rail.svelte';
	import { useSidebar, type SidebarShellProps } from './sidebar-core.svelte.js';

	let {
		side,
		variant,
		bordered = true,
		rail = true,
		railTooltipOpen,
		class: className,
		style,
		children,
		ref = $bindable(null),
		...props
	}: SidebarShellProps = $props();

	const sidebar = useSidebar();
	const shape = useShape();

	// Collapsed-peek: the edge strip reveals the sidebar as a floating
	// overlay without pinning it. Hover mode uses small intent/leave delays;
	// both modes dismiss on Escape or an outside press.
	// `!isResizing`: a drag can preview the collapsed state mid-gesture; the
	// shell must not swap to the peek strip then, or it would unmount the
	// rail holding the pointer capture and kill the drag.
	const peekEnabled = $derived(sidebar.peek !== 'none' && !sidebar.open && !sidebar.isResizing);
	$effect(() => {
		if (!(peekEnabled && sidebar.isPeeking)) return;
		const peek = sidebar.peek;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') sidebar.setIsPeeking(false);
		};
		const onPointerDown = (event: PointerEvent) => {
			if (!ref?.contains(event.target as Node)) sidebar.setIsPeeking(false);
		};
		// Hover mode holds the peek by geometric containment, not
		// enter/leave: a portalled tooltip or menu covering the card steals
		// the hit-test and fires pointerleave on the shell even though the
		// cursor never left the sidebar. Dismissal is armed only when the
		// pointer's position actually crosses out of the overlay's box (with
		// a little margin), and disarmed the moment it crosses back.
		let wasInside = true;
		const onPointerMove = (event: PointerEvent) => {
			const overlay = ref?.querySelector('[data-sidebar="peek"]') ?? ref;
			if (!overlay) return;
			const box = overlay.getBoundingClientRect();
			const inside =
				event.clientX >= box.left - 8 &&
				event.clientX <= box.right + 8 &&
				event.clientY >= box.top - 8 &&
				event.clientY <= box.bottom + 8;
			if (inside) {
				// Unconditional (not transition-gated): another surface's leave —
				// the hover-peek trigger's, say — may have armed a dismissal while
				// the pointer was already inside the box.
				wasInside = true;
				sidebar.cancelPeekTimer();
			} else if (wasInside) {
				wasInside = false;
				sidebar.scheduleDismissPeek();
			}
		};
		document.addEventListener('keydown', onKeyDown);
		document.addEventListener('pointerdown', onPointerDown);
		if (peek === 'hover') document.addEventListener('pointermove', onPointerMove);
		return () => {
			document.removeEventListener('keydown', onKeyDown);
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('pointermove', onPointerMove);
		};
	});
	const substrate = $derived.by(useSurface());
	const floatingLevel = $derived(Math.min(substrate + 1, 8));
	// Drag-resize needs the panel glued to the pointer; the spring resumes
	// for open/close. Reduced motion snaps instead of sliding — the state
	// change stays legible without the 256px of travel. The open/close ride
	// the SLOW tier: a whole column moving is the largest thing this
	// component animates (the sheet and peek stay on moderate — drawers
	// settle precisely, per the tier notes).
	const reduceMotion = $derived.by(useReducedMotion());
	// Mid-drag open flips — the collapse preview and its drag-back rescue —
	// ride the moderate tier instead of the drag's glued duration-0 tracking.
	// The flip is detected synchronously (transition must be right on the
	// very commit whose animate target changes; effects run too late), then
	// `dragFlip` holds the spring through its settle so pointer moves landing
	// right after a flip retarget the spring instead of snapping.
	// Counts drag flips, so each one restarts the hold; 0 is no hold.
	// Svelte: "synchronously" is a pre-effect, which runs before the motion attachments read
	// the transition.
	let dragFlip = $state(0);
	// Pinning open from an active peek: the panel is already fully on screen
	// as the overlay card, so while the width spring makes room the shell
	// must not clip — otherwise the visible sidebar wipes in from a mask it
	// never left. The state hold keeps the clip off through the spring.
	let pinFromPeekHold = $state(false);
	// Both holds start in the render whose `open` flipped (comparing with
	// the last render's `open` and `isPeeking`, kept as state): the provider
	// clears isPeeking in that same render, so only the previous render
	// still knows the card was up.
	let prevOpen = untrack(() => sidebar.open);
	let wasPeeking = untrack(() => sidebar.isPeeking);
	$effect.pre(() => {
		const open = sidebar.open;
		const isPeeking = sidebar.isPeeking;
		const isResizing = sidebar.isResizing;
		untrack(() => {
			if (prevOpen !== open) {
				prevOpen = open;
				if (isResizing) dragFlip += 1;
				if (open && wasPeeking) pinFromPeekHold = true;
			}
			if (wasPeeking !== isPeeking) wasPeeking = isPeeking;
			if (!isResizing && dragFlip !== 0) dragFlip = 0;
		});
	});
	$effect(() => {
		if (dragFlip === 0) return;
		const id = setTimeout(() => (dragFlip = 0), exitFallbackMs(spring.moderate));
		return () => clearTimeout(id);
	});
	$effect(() => {
		if (!pinFromPeekHold) return;
		const id = setTimeout(() => (pinFromPeekHold = false), exitFallbackMs(spring.slow));
		return () => clearTimeout(id);
	});
	const pinnedFromPeek = $derived(pinFromPeekHold);
	// False on the server and while hydrating, true after.
	let isClient = $state(false);
	$effect(() => {
		isClient = true;
	});
	// Below the drawer breakpoint the rail also gives its width back, on the
	// same exit tween as the CSS dissolve (slow.exit = 160ms), so the inset
	// slides into the space instead of snapping when display:none lands.
	const shown = $derived(sidebar.open && !sidebar.isMobile);
	const widthTransition = $derived(
		reduceMotion
			? { duration: 0 }
			: sidebar.isResizing
				? dragFlip !== 0
					? sidebar.open
						? spring.moderate
						: spring.moderate.exit
					: { duration: 0 }
				: shown
					? spring.slow
					: spring.slow.exit,
	);
	const offscreen = $derived(side === 'left' ? '-108%' : '108%');
	// Svelte: each motion target is named once, for the attachment and for the server-rendered
	// first frame (motionStyle), so the rail is drawn at its width before hydration.
	const shellMotion = (): MotionProps => ({
		initial: false,
		animate: { width: shown ? sidebar.width : '0rem' },
		transition: widthTransition,
	});
	// Svelte: the server's first frame, made once (PORTING.md, Motion); later changes to the
	// caller's `style` go through inlineStyle.
	const shellMotionStyle = motionStyle(shellMotion, () => style);
	const peekMotion = (): MotionProps => ({
		initial: reduceMotion ? false : { x: offscreen },
		animate: { x: 0 },
		transition: reduceMotion ? { duration: 0 } : spring.moderate,
	});
	const panelMotion = (): MotionProps => ({
		initial: false,
		animate: { x: sidebar.open ? '0%' : side === 'left' ? '-100%' : '100%' },
		transition: widthTransition,
	});
</script>

<div
	bind:this={ref}
	data-slot="sidebar"
	data-state={sidebar.open ? 'expanded' : 'collapsed'}
	data-collapsible={sidebar.open ? '' : 'offcanvas'}
	data-variant={variant}
	data-side={side}
	class={cn(
		// No bare `group` here: an unnamed group on the whole rail would
		// fire every descendant's group-hover (Button fills, icon strokes)
		// on rail hover. Named groups (menu-item etc.) handle row states.
		'peer shrink-0 sticky top-0 h-svh',
		// While peek is armed the 0-width shell must not clip the edge
		// strip or the overlay card — and the shell must rise above the
		// inset (a later sibling) so the card paints over it. Pinning from
		// a peek keeps both through the width spring for the same reason.
		peekEnabled || pinnedFromPeek ? 'z-[var(--z-sticky,30)]' : 'overflow-hidden',
		// Flex order (not DOM order) decides the side, so consumers can
		// keep Sidebar before SidebarInset regardless of `side`.
		side === 'right' && 'order-last',
		// The inset rail has no card edge of its own, so its scroll hairline
		// hugs the rows' 8px gutter instead of running panel-wide.
		variant === 'inset' && '[--scroll-divider-inset:8px]',
		BREAKPOINT_HIDDEN[sidebar.mobileBreakpoint],
		isClient && [BREAKPOINT_FADE_BASE, BREAKPOINT_FADE[sidebar.mobileBreakpoint]],
		// A non-standard breakpoint has no literal utility in the map, so
		// JS hides the shell (no fade, but never rail + drawer at once).
		!BREAKPOINT_HIDDEN[sidebar.mobileBreakpoint] && sidebar.isMobile && 'hidden',
		className,
	)}
	style={shellMotionStyle}
	{@attach inlineStyle(() => style)}
	{@attach motion(shellMotion)}
	onpointerenter={peekEnabled && sidebar.peek === 'hover' ? sidebar.cancelPeekTimer : undefined}
	onpointerleave={peekEnabled && sidebar.peek === 'hover'
		? () => {
				// While PEEKED, dismissal belongs to the geometric watcher above —
				// leave events lie whenever portalled content (tooltip, menu) covers
				// the card. This leave handler only retires a pending peek-arm when
				// the cursor departs before the intent delay lands.
				if (!sidebar.isPeeking) sidebar.cancelPeekTimer();
			}
		: undefined}
	{...props}
>
	{#if peekEnabled}
		<!-- Edge strip: the collapsed sidebar's reveal affordance. A thin
		     hairline brightens on hover; hover mode peeks after a short
		     intent delay, click mode on press. -->
		<button
			type="button"
			aria-label="Peek sidebar"
			aria-expanded={sidebar.isPeeking}
			class={cn(
				'group/peek-strip absolute inset-y-0 z-40 w-3 cursor-pointer outline-none',
				side === 'left' ? 'left-0' : 'right-0',
			)}
			onpointerenter={sidebar.peek === 'hover'
				? (event) => {
						if (event.pointerType === 'mouse') sidebar.schedulePeek();
					}
				: undefined}
			onclick={() => {
				sidebar.cancelPeekTimer();
				sidebar.setIsPeeking(true);
			}}
		>
			<span
				aria-hidden="true"
				class={cn(
					'absolute inset-y-0 w-px bg-border opacity-0 transition-opacity duration-80 group-hover/peek-strip:opacity-100 group-focus-visible/peek-strip:opacity-100',
					side === 'left' ? 'left-0' : 'right-0',
				)}
			></span>
		</button>
		{#if sidebar.isPeeking}
			<div
				data-sidebar="peek"
				class={cn(
					'absolute inset-y-2 z-50 flex flex-col overflow-hidden',
					// The card's edge inset matches where the PINNED rail's
					// content sits, so pinning from a peek never shifts the
					// rows sideways: floating pins into a card inset by the
					// same gutter; inset/sidebar pin flush to the edge.
					side === 'left'
						? variant === 'floating'
							? 'left-2'
							: 'left-0'
						: variant === 'floating'
							? 'right-2'
							: 'right-0',
					shape.container,
					surfaceClasses(floatingLevel, 3),
				)}
				style:width={`calc(${sidebar.width} - ${variant === 'floating' ? '1rem' : '0.5rem'})`}
				style={motionStyle(peekMotion)}
				{@attach motion(peekMotion)}
				out:presence={{
					exit: {
						x: offscreen,
						transition: reduceMotion ? { duration: 0 } : spring.moderate.exit,
					},
				}}
			>
				<SurfaceProvider value={floatingLevel}>{@render children?.()}</SurfaceProvider>
			</div>
		{/if}
	{:else}
		<div
			class={cn(
				'absolute inset-y-0 flex h-full flex-col',
				side === 'left' ? 'left-0' : 'right-0',
				// Floating floats its card inside a full gutter; inset only needs
				// the vertical inset (horizontal room belongs to the nav rows).
				variant === 'floating' && 'p-2',
				variant === 'inset' && 'py-2',
			)}
			style:width={sidebar.width}
			style={motionStyle(panelMotion)}
			{@attach motion(panelMotion)}
		>
			{#if variant === 'floating'}
				<div
					data-sidebar="sidebar"
					class={cn(
						'flex h-full w-full min-h-0 flex-col',
						shape.container,
						surfaceClasses(floatingLevel, 3),
					)}
				>
					<SurfaceProvider value={floatingLevel}>{@render children?.()}</SurfaceProvider>
				</div>
			{:else}
				<div
					data-sidebar="sidebar"
					class={cn(
						'flex h-full w-full min-h-0 flex-col',
						bordered &&
							variant === 'sidebar' &&
							(side === 'left' ? 'border-r border-border' : 'border-l border-border'),
					)}
				>
					{@render children?.()}
				</div>
			{/if}
			{#if rail}
				<SidebarRail
					tooltipOpen={railTooltipOpen}
					class={cn(
						// The floating card sits inside the panel's p-2 gutter, so the
						// grab strip (and its hover hairline) moves in to straddle the
						// card's edge instead of the panel's.
						variant === 'floating' &&
							(side === 'left' ? 'right-1 after:right-[3.5px]' : 'left-1 after:left-[3.5px]'),
						// Cards are vertically inset and rounded — the hover hairline
						// hugs the card's straight run: fully transparent through the
						// corner radius, then fading in over 24px (mirrored at the
						// bottom). The radius rides the shape system via CSS vars.
						variant !== 'sidebar' &&
							'after:inset-y-2 after:[mask-image:linear-gradient(to_bottom,transparent_var(--rail-fade-start),black_var(--rail-fade-end),black_calc(100%-var(--rail-fade-end)),transparent_calc(100%-var(--rail-fade-start)))]',
					)}
					style={variant !== 'sidebar'
						? `--rail-fade-start: ${shape.containerRadius}px; --rail-fade-end: ${shape.containerRadius + 24}px`
						: undefined}
				/>
			{/if}
		</div>
	{/if}
</div>
