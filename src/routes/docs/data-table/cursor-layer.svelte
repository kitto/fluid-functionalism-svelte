<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/scripted.tsx @ 6c7bfa59 (CursorLayer) -->
<script lang="ts">
	import FakeCursor from '#lib/docs/hero-fake-cursor.svelte';
	import type { Cursor, RootRef } from '#lib/docs/hero-shared.svelte.js';

	/** The cursor, in a box laid exactly over `rootRef` in the page's own
	 *  coordinates: it scrolls with the page, and is placed again when the
	 *  page's layout changes. A drag lifts its ghost into a layer above the
	 *  page (portalled to body), and a cursor inside the preview's own
	 *  stacking context would pass under it. */
	let {
		rootRef,
		cursor,
		playing,
	}: {
		rootRef: RootRef;
		cursor: Cursor;
		/** The script's cursor steps aside while a visitor's own is in the demo. */
		playing: boolean;
	} = $props();
	let at = $state<{ left: number; top: number } | null>(null);
	$effect(() => {
		const root = rootRef.current;
		if (!root) return;
		const place = () => {
			const r = root.getBoundingClientRect();
			const next = { left: r.left + window.scrollX, top: r.top + window.scrollY };
			if (!at || at.left !== next.left || at.top !== next.top) at = next;
		};
		place();
		// Anything above the demo changing height moves it down the page.
		const observer = new ResizeObserver(place);
		observer.observe(document.body);
		observer.observe(root);
		window.addEventListener('resize', place);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', place);
		};
	});
	const toBody = (node: HTMLElement) => {
		document.body.appendChild(node);
		return () => node.remove();
	};
</script>

{#if at}
	<div
		aria-hidden="true"
		class="pointer-events-none absolute z-[calc(var(--z-popover,60)+1)] size-0 transition-opacity duration-150"
		style:left="{at.left}px"
		style:top="{at.top}px"
		style:opacity={playing ? 1 : 0}
		{@attach toBody}
	>
		<!-- A real pointer's size: these demos are components at full size,
		     not the skill page's small frames. -->
		<FakeCursor x={cursor.x} y={cursor.y} scale={cursor.scale} opacity={cursor.opacity} size={24} />
	</div>
{/if}
