<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/popup.ts @ 033f95e7 (PopupShield) -->
<script lang="ts">
	import { scrollerFor } from './popup.js';

	/**
	 * A clear layer laid over the page, just under an open popup. While the
	 * popup is open the pointer lights nothing else, so its trigger stays the
	 * one thing marked, and a press on the layer is a press outside the popup,
	 * which closes it. Render it beside the popup's content, never inside it.
	 *
	 * `anchor` cuts a hole over an element that stays live while the popup is
	 * open, such as a combobox's text field.
	 *
	 * The wheel passes through: the layer sits under `body`, so on its own a
	 * wheel over it could only reach the document, and a scrolling panel
	 * underneath would hold still for as long as the popup is open.
	 *
	 * Svelte: `anchor` is a getter for the element (React: a ref). The layer
	 * moves to `body` from an attachment, as React's portal puts it there.
	 */
	let {
		open,
		anchor,
	}: {
		open: boolean;
		anchor?: () => Element | null | undefined;
	} = $props();

	let shield = $state<HTMLDivElement | null>(null);

	$effect.pre(() => {
		const el = anchor?.();
		if (!shield || !el) return;
		const layer = shield;
		const cut = () => {
			const r = el.getBoundingClientRect();
			layer.style.setProperty(
				'clip-path',
				'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ' +
					`${r.left}px ${r.top}px, ${r.left}px ${r.bottom}px, ${r.right}px ${r.bottom}px, ` +
					`${r.right}px ${r.top}px, ${r.left}px ${r.top}px)`,
			);
		};
		cut();
		const observer = new ResizeObserver(cut);
		observer.observe(el);
		// The anchor can move without resizing or scrolling, when content
		// above it changes height. The body resizing catches most of that.
		observer.observe(document.body);
		window.addEventListener('scroll', cut, true);
		window.addEventListener('resize', cut);
		return () => {
			observer.disconnect();
			window.removeEventListener('scroll', cut, true);
			window.removeEventListener('resize', cut);
		};
	});

	$effect(() => {
		if (!shield) return;
		const layer = shield;
		const onWheel = (e: WheelEvent) => {
			// Ctrl + wheel is a pinch zoom, not a scroll.
			if (e.ctrlKey) return;
			const under = document
				.elementsFromPoint(e.clientX, e.clientY)
				.find((el) => el.getAttribute('data-slot') !== 'popup-shield');
			const scroller = under && scrollerFor(under, e.deltaX, e.deltaY);
			// No panel to move: the browser scrolls the document as usual.
			if (!scroller) return;
			e.preventDefault();
			const unit =
				e.deltaMode === WheelEvent.DOM_DELTA_LINE
					? 16
					: e.deltaMode === WheelEvent.DOM_DELTA_PAGE
						? scroller.clientHeight
						: 1;
			scroller.scrollBy(e.deltaX * unit, e.deltaY * unit);
		};
		// Not passive: a wheel handed to a panel must not also move the page.
		layer.addEventListener('wheel', onWheel, { passive: false });
		return () => layer.removeEventListener('wheel', onWheel);
	});

	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return () => node.remove();
	}
</script>

{#if open}
	<!-- pointer-events-auto: a modal dialog turns the pointer off for
	     everything outside itself, and this layer sits outside. -->
	<div
		bind:this={shield}
		{@attach portal}
		aria-hidden="true"
		data-slot="popup-shield"
		class="pointer-events-auto fixed inset-0 z-[calc(var(--z-popover,60)-1)]"
		oncontextmenu={(e) => e.preventDefault()}
	></div>
{/if}
