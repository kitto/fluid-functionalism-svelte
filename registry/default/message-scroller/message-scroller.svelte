<!-- Ported from mickadesign/fluid-functionalism registry/default/message-scroller.tsx @ 033f95e7 (MessageScroller) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { animate } from 'motion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import {
		END_THRESHOLD,
		SCROLL_KEYS,
		maxTop,
		setMessageScrollerContext,
		type MessageScrollerProps,
	} from './message-scroller.svelte.js';

	let {
		autoScroll = true,
		peek = 16,
		viewportClassName,
		label = 'Conversation',
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: MessageScrollerProps = $props();

	const reduceMotion = useReducedMotion();
	let viewport = $state<HTMLDivElement | null>(null);
	let contentEl: HTMLDivElement | null = null;
	let spacer = $state<HTMLDivElement | null>(null);
	let anchorEl: HTMLElement | null = null;
	// True while the view follows the end. Scrolling away by hand clears it.
	let follow = true;
	// The last scrollTop this component wrote, to tell its own scroll events
	// from the reader's.
	let writtenTop = -1;
	let glide: ReturnType<typeof animate> | null = null;
	// Rows that mount with the scroller are history: no glide, no spacer.
	let ready = false;
	let atEnd = $state(true);

	const writeTop = (top: number) => {
		const el = viewport;
		if (!el) return;
		el.scrollTop = top;
		// Read back: the browser clamps and rounds.
		writtenTop = el.scrollTop;
	};

	const syncAtEnd = () => {
		const el = viewport;
		if (!el) return;
		atEnd = maxTop(el) - el.scrollTop <= END_THRESHOLD;
	};

	/** Size the spacer so the anchored row can sit `peek` px under the top
	 *  edge when the view is scrolled to its end. Offsets, never rects: they
	 *  ignore a scaled ancestor. */
	const sizeSpacer = () => {
		const content = contentEl;
		if (!viewport || !content || !spacer) return;
		const anchor = anchorEl;
		let height = 0;
		if (anchor && content.contains(anchor)) {
			let anchorTop = 0;
			let node: HTMLElement | null = anchor;
			while (node && node !== viewport) {
				anchorTop += node.offsetTop;
				node = node.offsetParent as HTMLElement | null;
			}
			// Everything under the content's last row that scrolls with it: the
			// viewport's own bottom padding.
			const paddingBottom = parseFloat(getComputedStyle(viewport).paddingBottom) || 0;
			const contentEnd = content.offsetTop + content.offsetHeight + paddingBottom;
			height = Math.max(0, anchorTop - peek + viewport.clientHeight - contentEnd);
		}
		spacer.style.height = `${height}px`;
	};

	const stopGlide = () => {
		glide?.stop();
		glide = null;
	};

	/** Glide to the end. The target is read every frame, so a reply that
	 *  grows mid-flight is still caught. */
	const glideToEnd = () => {
		const el = viewport;
		if (!el) return;
		stopGlide();
		follow = true;
		if (reduceMotion()) {
			writeTop(maxTop(el));
			syncAtEnd();
			return;
		}
		const start = el.scrollTop;
		glide = animate(0, 1, {
			...spring.slow,
			bounce: 0,
			onUpdate: (progress) => {
				writeTop(start + (maxTop(el) - start) * progress);
			},
			onComplete: () => {
				glide = null;
				writeTop(maxTop(el));
				syncAtEnd();
			},
		});
	};

	const registerAnchor = (el: HTMLElement, present: boolean) => {
		if (!present) {
			// The anchored row left: drop it, and the spacer with it.
			if (anchorEl === el) {
				anchorEl = null;
				if (spacer) spacer.style.height = '0px';
			}
			return;
		}
		if (!ready) return;
		anchorEl = el;
		sizeSpacer();
		glideToEnd();
	};

	// Content or viewport changed size: re-fit the spacer, then keep the end
	// in view if the reader is following.
	const onResize = () => {
		const el = viewport;
		if (!el) return;
		sizeSpacer();
		if (autoScroll && follow && !glide) {
			writeTop(maxTop(el));
		}
		syncAtEnd();
	};

	// The effect below owns the observer: it builds it, watches the viewport
	// and whatever content is mounted, and disconnects it. The content's ref
	// only hands a later (re)mounted content to the live observer.
	let observer: ResizeObserver | null = null;
	const contentRef = (el: HTMLDivElement | null) => {
		const previous = contentEl;
		contentEl = el;
		if (!observer) return;
		if (previous && previous !== el) observer.unobserve(previous);
		if (el) observer.observe(el);
	};

	// Open at the end, before the first paint.
	$effect(() => {
		const el = viewport;
		untrack(() => {
			if (typeof ResizeObserver !== 'undefined') {
				const next = new ResizeObserver(onResize);
				if (el) next.observe(el);
				if (contentEl) next.observe(contentEl);
				observer = next;
			}
			if (el) writeTop(maxTop(el));
		});
		// Svelte: ready from the next microtask, so rows mounting with the
		// scroller stay history whichever runs first, their effects or this one.
		let live = true;
		queueMicrotask(() => {
			if (live) ready = true;
		});
		return () => {
			live = false;
			ready = false;
			stopGlide();
			observer?.disconnect();
			observer = null;
		};
	});

	/** The reader takes over mid-glide: stop where it is, and re-read from
	 *  the real position whether the view still follows. Without this the
	 *  follow stayed on, and the next streamed chunk jumped to the end. */
	const interrupt = () => {
		if (!glide) return;
		stopGlide();
		const el = viewport;
		if (el) {
			follow = maxTop(el) - el.scrollTop <= END_THRESHOLD;
		}
		syncAtEnd();
	};

	const onScroll = () => {
		const el = viewport;
		if (!el) return;
		// Our own write: nothing to learn from it.
		if (Math.abs(el.scrollTop - writtenTop) < 1) return;
		follow = maxTop(el) - el.scrollTop <= END_THRESHOLD;
		syncAtEnd();
	};

	setMessageScrollerContext({
		get atEnd() {
			return atEnd;
		},
		scrollToEnd: glideToEnd,
		registerAnchor,
		contentRef,
	});
</script>

<div bind:this={ref} class={cn('relative flex min-h-0 flex-col', className)} {...props}>
	<!-- layoutScroll: rows with layout motion measure against this
	     scroller, so scrolling never reads as a position change.
	     Svelte: the adapter's layoutPosition re-bases on scroll by itself.
	     The reader takes over: a glide in flight stops where it is.
	     Only keys that scroll: a modifier or Tab leaves the glide alone. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a scrolling region is focusable so the keyboard can scroll it; its listeners only watch the reader scroll) -->
	<div
		bind:this={viewport}
		role="region"
		aria-label={label}
		tabindex={0}
		onscroll={onScroll}
		onwheel={interrupt}
		ontouchstart={interrupt}
		onpointerdown={interrupt}
		onkeydown={(event) => {
			if (SCROLL_KEYS.has(event.key)) interrupt();
		}}
		class={cn(
			'relative min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none [overflow-anchor:none]',
			// Focusable, so it shows where focus is. Inset: the frame clips.
			'focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			viewportClassName,
		)}
	>
		{@render children()}
		<div bind:this={spacer} aria-hidden="true" class="shrink-0"></div>
	</div>
</div>
