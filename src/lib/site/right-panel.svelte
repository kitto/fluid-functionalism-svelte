<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ d26eb157 (RightPanel) -->
<script lang="ts">
	/** Desktop-only right column that mirrors the left sidebar styling. */
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { page } from '$app/state';
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { spring } from '#lib/springs.js';
	import {
		motion,
		motionStyle,
		presence,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import RailHairline from '#lib/rail-hairline.svelte';
	import RightRailTarget from '#lib/right-rail-target.svelte';
	import { showShortcutToast } from '#lib/docs/settings-toast.js';
	import SettingsContent from './settings-content.svelte';
	import GitHubStarButton from './github-star-button.svelte';
	import Credit from './credit.svelte';

	// The bare "]" key shows/hides the panel — the mirror of the left rail's
	// "[" (the sidebar provider only ever claims its own side's key, so "]" is
	// free while no right-side Sidebar is mounted). Same guards as the other
	// site shortcuts: no modifiers, and typing surfaces own their keys.
	let open = $state(true);
	const reduceMotion = $derived.by(useReducedMotion());

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== ']') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		// Below xl the panel doesn't render — a shortcut that visibly does
		// nothing (but toasts and flips state) reads as broken.
		if (!window.matchMedia('(min-width: 1280px)').matches) return;
		const target = e.target as HTMLElement | null;
		if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable)
			return;
		e.preventDefault();
		open = !open;
		showShortcutToast(']', open ? 'Properties panel expanded' : 'Properties panel collapsed');
	}

	// The panel's own read of the xl breakpoint. The server and the first
	// client render assume desktop.
	// Below xl the panel also gives its width back while xl-fade-block fades
	// it, so the page slides into the space instead of snapping once
	// display:none lands (the exit tween matches the CSS fade's 160ms).
	const xl = new MediaQuery('(min-width: 1280px)', true);
	/** False on the server and while hydrating, true after. Gates the
	 *  xl-fade-block transition, so the panel is on screen at first paint
	 *  instead of fading in on its own. */
	let isClient = $state(false);
	onMount(() => {
		isClient = true;
	});
	const shown = $derived(open && xl.current);
	const icons = useIcons();
	const PanelRightIcon = $derived(icons['panel-right']);
	// The changelog's rail holds its Releases index alone: nothing on that
	// page reacts to the settings, which stay a ⌘K or a shortcut away.
	const showSettings = $derived(page.url.pathname.replace(/(.)\/$/, '$1') !== '/changelog');
	const reopenMotion = (): MotionProps => ({
		initial: reduceMotion ? false : { opacity: 0, scale: 0.95 },
		animate: { opacity: 1, scale: 1 },
		transition: reduceMotion ? { duration: 0 } : spring.fast,
	});
	const railMotion = (): MotionProps => ({
		initial: false,
		animate: {
			// 256px of panel plus 4px either side, which the negative left
			// margin and the trimmed right one give back: the clip (here and
			// the scroll area's) sits 4px out, so focus rings drawn 2px outside
			// the controls flush with the panel's edges aren't cut off.
			width: shown ? 264 : 0,
			marginLeft: shown ? -4 : 0,
			// 16px on the right, matching the 16px top (sticky top-4) and the
			// 16px the max-h calc leaves at the bottom — one even inset.
			marginRight: shown ? 12 : 0,
		},
		transition: reduceMotion ? { duration: 0 } : shown ? spring.slow : spring.slow.exit,
	});
	const panelMotion = (): MotionProps => ({
		initial: false,
		animate: { opacity: open ? 1 : 0 },
		transition: reduceMotion ? { duration: 0 } : open ? spring.slow : spring.slow.exit,
	});
</script>

<svelte:document onkeydown={onKeyDown} />

<!-- Collapsed, the panel leaves a way back in its own top-right spot —
     the same ghost trigger the sidebar uses, mirrored. -->
{#if !open}
	<!-- Mirrors the left rail's reopen trigger: same top-4 inset from
	     its edge, same default trigger size. -->
	<div
		class="fixed top-4 right-4 z-[calc(var(--z-sticky,30)+1)] max-xl:hidden"
		style={motionStyle(reopenMotion)}
		{@attach motion(reopenMotion)}
		out:presence={{
			exit: { opacity: 0, transition: reduceMotion ? { duration: 0 } : spring.fast.exit },
		}}
	>
		<Tooltip side="left" content="Expand properties panel" shortcut="]">
			{#snippet children(tooltipProps)}
				<Button
					{...tooltipProps}
					variant="ghost"
					size="icon"
					aria-label="Expand properties panel"
					onclick={() => (open = true)}
				>
					<PanelRightIcon />
				</Button>
			{/snippet}
		</Tooltip>
	</div>
{/if}
<!-- Below xl the panel fades out where it stands: xl-fade-block keeps
     display:block through the fade (allow-discrete), so the panel holds
     its space and never covers the page, and the content widens into it
     once the fade ends. (Fixed positioning during the fade saved that
     second reflow, but left the panel over the content as the left
     sidebar collapsed under it.) The wrapper carries the fade/sticky so
     pages can stack a second panel (RightRailTarget) below the settings.
     xl-fade-block sets display:block at ≥xl, so the flex column lives on an
     inner wrapper (else it would override `flex` and drop the gap).
     The "]" toggle animates width/margin (the sidebar-shell technique: the
     outer collapses while the inner keeps its true width) so the page
     content reflows into the space instead of snapping. Its fade runs on
     the inner wrapper: an inline opacity on the outer one would outrank
     xl-fade-block's, and the panel would pop out below xl at full
     opacity instead of fading.
     Collapsed is width:0 + opacity:0 — still in the DOM, so without
     inert every control inside would stay tabbable and announced. -->
<div
	class="shrink-0 overflow-hidden sticky top-4 self-start mt-4 xl-fade-block max-xl:pointer-events-none"
	data-ready={isClient || undefined}
	style:pointer-events={open ? undefined : 'none'}
	inert={open ? undefined : true}
	style={motionStyle(railMotion)}
	{@attach motion(railMotion)}
>
	<div class="w-[264px]" style={motionStyle(panelMotion)} {@attach motion(panelMotion)}>
		<!-- Taller stacks (settings + playground controls) scroll within the
		     viewport instead of running past it — the house ScrollArea (quiet
		     thumb on the overlay ramp), scroll-fade dissolving the clipped
		     edges. The fade sits on the viewport itself, so it starts at the
		     panel's true edge — any breathing room lives INSIDE the scroller,
		     under the mask, never outside pushing the gradient down.
		     max-h leaves room for the credit pinned under the panel: its 32px
		     row and 16px over it, on top of the 16px insets above and below.
		     Ours: 80px, for the Ported by row's 32px under Created by. -->
		<ScrollArea viewportClassName="scroll-fade max-h-[calc(100svh-2rem-80px)]">
			<!-- Groups stack like the left sidebar's: each later one brings its own
			     16px (pt-4) above its label. -->
			<div class="flex flex-col px-1">
				{#if showSettings}
					<!-- contain-inline-size: the rail's scroll area sizes to its content,
					     so the card's one-line labels would widen it past the rail;
					     contained, it takes the rail's width and the values truncate.
					     A group like the left sidebar's: no card, a small label with the
					     star count on its right, a hairline under it. -->
					<aside class="contain-inline-size">
						<div class="flex h-8 items-center justify-between pl-2">
							<h2 class="text-site-caption text-foreground">Make them yours</h2>
							<GitHubStarButton />
						</div>
						<RailHairline />
						<SettingsContent credit={false} />
					</aside>
				{/if}

				<!-- Page-owned slot — e.g. the Card doc's Playground controls. -->
				<RightRailTarget />
			</div>
		</ScrollArea>
		<!-- The credit, pinned to the page's bottom-right corner in the panel's
		     column: 16px off the bottom like the panel's 16px off the top, and
		     fading with it. -->
		<Credit class="fixed bottom-4 right-4 w-64" />
	</div>
</div>
