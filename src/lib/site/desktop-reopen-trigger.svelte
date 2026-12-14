<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar-layout.tsx @ d26eb157 (DesktopReopenTrigger) -->
<script lang="ts">
	// Desktop reopen affordance: collapsing the rail (the "[" key, the rail
	// click) would otherwise leave NO visible way back — the layout's only
	// trigger is the xl:hidden mobile one. The trigger fades in at the rail's
	// top-left, carrying its own "Expand sidebar [" tooltip, and fades away
	// once the rail is open again — the mirror of the right panel's
	// "Properties panel" reopen button.
	import { spring } from '#lib/springs.js';
	import {
		motion,
		motionStyle,
		presence,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { SidebarTrigger, useSidebar } from '#lib/components/ui/sidebar/index.js';

	const sidebar = useSidebar();
	const reduceMotion = $derived.by(useReducedMotion());
	const triggerMotion = (): MotionProps => ({
		initial: reduceMotion ? false : { opacity: 0, scale: 0.95 },
		animate: { opacity: 1, scale: 1 },
		transition: reduceMotion ? { duration: 0 } : spring.fast,
	});
</script>

{#if !sidebar.open}
	<!-- One step over sticky chrome, so a fixed Banner scrolling under the
	     corner never ties with the trigger; still under a dialog's scrim. -->
	<div
		class="max-xl:hidden fixed top-4 left-4 z-[calc(var(--z-sticky,30)+1)]"
		style={motionStyle(triggerMotion)}
		{@attach motion(triggerMotion)}
		out:presence={{
			exit: { opacity: 0, transition: reduceMotion ? { duration: 0 } : spring.fast.exit },
		}}
	>
		<SidebarTrigger />
	</div>
{/if}
