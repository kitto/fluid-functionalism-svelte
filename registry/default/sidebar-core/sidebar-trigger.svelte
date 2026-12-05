<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (SidebarTrigger) -->
<script lang="ts">
	// Ghost icon button calling toggleSidebar(). The icon mirrors the
	// sidebar's side, and its tooltip names the action with the toggle
	// keystroke by default.
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { useShortcutKey } from './use-shortcut-key.svelte.js';
	import { chain, useSidebar, type SidebarTriggerProps } from './sidebar-core.svelte.js';

	let {
		onclick,
		size,
		children: content,
		ref = $bindable(null),
		...props
	}: SidebarTriggerProps = $props();

	const sidebar = useSidebar();
	const shortcutKey = useShortcutKey();
	// With hover-peek enabled, the COLLAPSED trigger is a peek affordance
	// too: resting on it floats the rail out exactly like the edge strip —
	// same shared intent timer, so moving from the trigger into the peeked
	// card (or back) cancels the pending dismissal.
	const hoverPeek = $derived(sidebar.peek === 'hover' && !sidebar.isMobile && !sidebar.open);
	const icons = useIcons();
	const TriggerIcon = $derived(
		sidebar.side === 'right' ? icons['panel-right'] : icons['panel-left'],
	);
	const sizeVariant = $derived.by(useSizeVariant());
	const iconSize = $derived(
		sizeVariant === 'compact' ? ('icon-compact' as const) : ('icon' as const),
	);
	const collapsed = $derived(sidebar.isMobile ? !sidebar.openMobile : !sidebar.open);
</script>

<Tooltip
	side="bottom"
	content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
	shortcut={shortcutKey()}
>
	{#snippet children(tooltipProps)}
		<Button
			{...tooltipProps}
			bind:ref
			variant="ghost"
			size={size ?? iconSize}
			data-sidebar="trigger"
			aria-label="Toggle Sidebar"
			onclick={chain<MouseEvent>(tooltipProps.onclick, (event) => {
				onclick?.(event as Parameters<NonNullable<typeof onclick>>[0]);
				sidebar.toggleSidebar();
			})}
			onpointerenter={chain<PointerEvent>(
				tooltipProps.onpointerenter,
				hoverPeek
					? (event) => {
							if (event.pointerType !== 'mouse') return;
							if (sidebar.isPeeking) sidebar.cancelPeekTimer();
							else sidebar.schedulePeek();
						}
					: undefined,
			)}
			onpointerleave={chain<PointerEvent>(
				tooltipProps.onpointerleave,
				hoverPeek
					? () => {
							// While PEEKED the shell's geometric watcher owns dismissal — a
							// leave fired here can be the peek card sliding over a stationary
							// cursor (layout-driven boundary event, no accompanying move to
							// disarm it), which would flicker the peek closed and open again.
							// This leave only retires a pending intent timer.
							if (!sidebar.isPeeking) sidebar.cancelPeekTimer();
						}
					: undefined,
			)}
			{...props}
		>
			{#if content}{@render content()}{:else}<TriggerIcon />{/if}
		</Button>
	{/snippet}
</Tooltip>
