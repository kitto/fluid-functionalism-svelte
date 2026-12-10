<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ d26eb157 (SidebarRail) -->
<script lang="ts">
	// The grab strip on the sidebar's inner edge, rendered by default inside
	// the desktop shell: drag it to resize (clamped), click it to collapse, and
	// its tooltip explains both with the toggle keystroke. Hovering it
	// brightens the edge border.
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { Tooltip, TooltipShortcut } from '#lib/components/ui/tooltip/index.js';
	import { useShortcutKey } from './use-shortcut-key.svelte.js';
	import {
		SIDEBAR_COLLAPSE_SLOP,
		SIDEBAR_MAX_WIDTH,
		SIDEBAR_MIN_WIDTH,
		chain,
		useSidebar,
		type SidebarRailProps,
	} from './sidebar-core.svelte.js';

	let {
		class: className,
		tooltipOpen,
		ref = $bindable(null),
		...props
	}: SidebarRailProps = $props();

	const sidebar = useSidebar();
	const shortcutKey = useShortcutKey();
	let drag: { startX: number; startWidth: number; moved: boolean; collapsed: boolean } | null =
		null;
	let dragging = $state(false);

	function onpointerdown(event: PointerEvent) {
		const panel = ref?.closest('[data-slot="sidebar"]') as HTMLElement | null;
		if (!panel) return;
		drag = { startX: event.clientX, startWidth: panel.offsetWidth, moved: false, collapsed: false };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function onpointermove(event: PointerEvent) {
		if (!drag) return;
		const dx = event.clientX - drag.startX;
		if (!drag.moved && Math.abs(dx) < 4) return;
		if (!drag.moved) {
			drag.moved = true;
			dragging = true;
			sidebar.setIsResizing(true);
		}
		const delta = sidebar.side === 'left' ? dx : -dx;
		const raw = drag.startWidth + delta;
		// Dragged well past the minimum, toward the edge: preview the collapse
		// but keep the drag session alive — pulling back past the threshold
		// re-expands, so an overshoot isn't committed until release.
		if (raw < SIDEBAR_MIN_WIDTH - SIDEBAR_COLLAPSE_SLOP) {
			if (!drag.collapsed) {
				drag.collapsed = true;
				sidebar.setWidth(`${SIDEBAR_MIN_WIDTH}px`);
				sidebar.setOpen(false);
			}
			return;
		}
		if (drag.collapsed) {
			drag.collapsed = false;
			sidebar.setOpen(true);
		}
		const next = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, raw));
		sidebar.setWidth(`${next}px`);
	}

	function onpointerup(event: PointerEvent) {
		const last = drag;
		drag = null;
		(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
		dragging = false;
		sidebar.setIsResizing(false);
		// A press that never turned into a drag is the collapse click.
		if (last && !last.moved) sidebar.toggleSidebar();
	}

	// A cancelled pointer (touch interruption, capture loss) ends the drag
	// where it stands — no collapse-click, capture is already released.
	function onpointercancel() {
		drag = null;
		dragging = false;
		sidebar.setIsResizing(false);
	}

	const semibold = `font-variation-settings: ${fontWeights.semibold}`;
</script>

<Tooltip
	side={sidebar.side === 'left' ? 'right' : 'left'}
	sideOffset={8}
	followCursor="y"
	forceOpen={dragging ? false : tooltipOpen}
>
	{#snippet content()}
		<!-- The flex column escapes the tooltip surface's text-box trim, so
		     BOTH lines re-apply it and the gap alone carries the line rhythm
		     — an untrimmed line would smuggle its half-leading back in as
		     lopsided padding. -->
		<span class="flex flex-col items-start gap-2">
			<span class="[text-box:trim-both_cap_alphabetic]">
				<span style={semibold}>Drag</span> to resize
			</span>
			<span class="flex items-center gap-1.5">
				<span class="[text-box:trim-both_cap_alphabetic]">
					<span style={semibold}>Click</span> to collapse
				</span>
				<TooltipShortcut children={shortcutKey()} />
			</span>
		</span>
	{/snippet}
	{#snippet children(tooltipProps)}
		<button
			{...tooltipProps}
			bind:this={ref}
			type="button"
			data-sidebar="rail"
			aria-label="Resize or collapse sidebar"
			tabindex={-1}
			onpointerdown={chain(tooltipProps.onpointerdown, onpointerdown)}
			onpointermove={chain(tooltipProps.onpointermove, onpointermove)}
			onpointerup={chain(tooltipProps.onpointerup, onpointerup)}
			onpointercancel={chain(tooltipProps.onpointercancel, onpointercancel)}
			class={cn(
				// touch-none: without it the browser claims a touch drag for
				// scrolling and pointercancels the resize mid-gesture.
				'absolute inset-y-0 z-20 w-2 cursor-col-resize touch-none outline-none',
				// Positioned from context (not group-data selectors) so variant
				// offsets passed via className can win the merge.
				sidebar.side === 'left' ? 'right-0' : 'left-0',
				// Hovering brightens the edge border the shell draws by default;
				// a pinned tooltip brightens it too, so the spotlight reads as
				// the hover it stands in for.
				'after:absolute after:inset-y-0 after:w-px after:bg-transparent hover:after:bg-foreground/25 after:transition-colors after:duration-80',
				tooltipOpen && 'after:bg-foreground/25',
				sidebar.side === 'left' ? 'after:right-0' : 'after:left-0',
				className,
			)}
			{...props}
		></button>
	{/snippet}
</Tooltip>
