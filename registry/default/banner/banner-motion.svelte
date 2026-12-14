<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ d26eb157 (BannerMotion) -->
<script lang="ts">
	// Svelte: AnimatePresence + usePresence become `present`, which keeps the banner mounted
	// until its dismiss finishes; `open` coming back mid-dismiss picks the appear up from
	// wherever the banner is, as usePresence's isPresent flipping back does. Framer's motion
	// values become motion's own, written to the elements' styles by the two attachments.
	import { untrack, type Snippet } from 'svelte';
	import { animate, motionValue } from 'motion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { focusNeighbour, type BannerMotionConfig } from './banner.svelte.js';

	let {
		open,
		fixed,
		reduceMotion,
		config,
		children,
	}: {
		open: boolean;
		fixed: boolean;
		reduceMotion: boolean;
		config: BannerMotionConfig;
		children: Snippet;
	} = $props();

	// A banner that is open on first render arrives already in place.
	const startsOpen = untrack(() => open);
	let present = $state(startsOpen);
	const scaled = $derived(!fixed && !reduceMotion);
	// A fixed bar rides its row both ways: its bottom edge sits on the row's,
	// so it slides down into an opening row and up out of a closing one.
	const slides = $derived(fixed && !reduceMotion);

	// How open the row is (as a share of the banner's height), how shown and
	// how large the banner is. Every style below is one of these or derived
	// from one, so the row and the banner render from the same frame.
	const row = motionValue(startsOpen ? 1 : 0);
	const shown = motionValue(startsOpen ? 1 : 0);
	const scale = motionValue(1);
	// The gap a flex-column parent puts next to the banner, measured when the
	// banner mounts (before it paints), and taken back as the row closes.
	const gap = motionValue(0);
	// The row clips only while it has to. Appearing inline, the banner's
	// slow-tier bounce takes it a touch past full size; the row lets that show
	// rather than cutting its edges. Leaving, the banner never outgrows the
	// row, so clipping costs nothing; a fixed bar slides out of it.
	const overflow = motionValue(untrack(() => (fixed ? 'hidden' : 'visible')));

	let root: HTMLDivElement | null = null;

	$effect(() => {
		const isOpen = open;
		const reduce = reduceMotion;
		const isFixed = fixed;
		const isScaled = scaled;
		const isSlides = slides;
		// AnimatePresence hands out a new `safeToRemove` on every render while a
		// banner leaves, and the config may change mid-flight. Reading both
		// through refs keeps a parent re-render from restarting an animation.
		// Svelte: the config is read untracked, so only the values above restart it.
		return untrack(() => {
			const { appear: enter, dismiss: leave } = config;

			if (isOpen) {
				// Svelte: a banner that had gone mounts again from the start, as a new
				// BannerMotion does upstream.
				if (!present) {
					row.set(0);
					shown.set(0);
					scale.set(isScaled ? enter.fromScale : 1);
					present = true;
				}
				// Appearing (or coming back mid-dismiss, from wherever it is): the row
				// opens. Inline, the banner fades in and grows just behind it; a fixed
				// bar slides down into the row and fades in with it.
				overflow.set(isFixed ? 'hidden' : 'visible');
				const opening = animate(row, 1, reduce ? { duration: 0 } : enter.row);
				if (isSlides) {
					const follow = row.on('change', (v) => shown.set(v));
					return () => {
						follow();
						opening.stop();
					};
				}
				const show = animate(shown, 1, reduce ? spring.fast : enter.banner);
				const grow = isScaled ? animate(scale, 1, enter.banner) : undefined;
				return () => {
					opening.stop();
					show.stop();
					grow?.stop();
				};
			}

			if (!present) return;
			let cancelled = false;
			const remove = () => {
				if (!cancelled) present = false;
			};

			// Leaving with keyboard focus inside: hand it to a neighbour, so it
			// doesn't fall back to the top of the page when the banner unmounts.
			if (root?.contains(document.activeElement)) focusNeighbour(root);

			if (reduce) {
				const hide = animate(shown, 0, spring.fast.exit);
				hide.then(remove);
				return () => {
					cancelled = true;
					hide.stop();
				};
			}

			// Dismissing: the row closes from the start, and the banner rides it.
			// Inline, the banner is gone by the time the row is `shrinkTo` open,
			// shrinking toward `shrinkTo` as it fades, so it is never taller than the
			// row; a fixed bar fades over the whole close. Both start from wherever
			// the banner is, so a dismiss mid-appear doesn't jump.
			overflow.set('hidden');
			const end = isFixed ? 0 : Math.min(leave.shrinkTo, 0.99);
			const rowFrom = row.get();
			const shownFrom = shown.get();
			const scaleFrom = scale.get();
			const unfollow = row.on('change', (v) => {
				const left = rowFrom > end ? (v - end) / (rowFrom - end) : rowFrom > 0 ? v / rowFrom : 0;
				shown.set(shownFrom * Math.min(1, Math.max(0, left)));
				if (isScaled) scale.set(Math.min(scaleFrom, Math.max(v, end)));
			});
			const close = animate(row, 0, leave.row);
			close.then(remove);
			return () => {
				cancelled = true;
				unfollow();
				close.stop();
			};
		});
	});

	// Svelte: framer's style motion values, written straight to the row.
	function attachRow(node: HTMLDivElement) {
		root = node;
		// Measured as the banner mounts, before it paints, so the first frame
		// already takes the gap back.
		const parent = node.parentElement;
		if (parent) {
			const style = getComputedStyle(parent);
			const column =
				parent.children.length > 1 &&
				style.display.endsWith('flex') &&
				style.flexDirection.startsWith('column');
			gap.set(column ? parseFloat(style.rowGap) || 0 : 0);
		}
		const apply = () => {
			const r = row.get();
			node.style.gridTemplateRows = `${r}fr`;
			node.style.marginBottom = `${(r - 1) * gap.get()}px`;
			node.style.overflow = overflow.get();
		};
		apply();
		const offs = [row.on('change', apply), gap.on('change', apply), overflow.on('change', apply)];
		return () => {
			for (const off of offs) off();
			if (root === node) root = null;
		};
	}

	// …and to the banner.
	function attachBanner(node: HTMLDivElement) {
		const apply = () => {
			const s = scale.get();
			const y = slides ? `${(row.get() - 1) * 100}%` : '0%';
			const parts = [];
			if (y !== '0%') parts.push(`translateY(${y})`);
			if (s !== 1) parts.push(`scale(${s})`);
			node.style.opacity = String(shown.get());
			node.style.transform = parts.length ? parts.join(' ') : 'none';
			// A banner that is mostly faded takes no clicks: one appearing can't catch
			// clicks meant for what's under it, and one leaving can't be hit twice.
			node.style.pointerEvents = shown.get() > 0.5 ? 'auto' : 'none';
		};
		apply();
		const offs = [shown.on('change', apply), scale.on('change', apply), row.on('change', apply)];
		return () => {
			for (const off of offs) off();
		};
	}
</script>

{#if present}
	<!-- w-full: the banner is a container (for its narrow layout), so it
	     can't size to its content and has to take the full row.

	     The clip sits on the grid, not on the track's item: below 1fr,
	     Chrome sizes the grid to f of the content but the track itself to
	     f² (0.5fr renders a quarter). The grid's height is the space the
	     banner takes, so clipping there keeps what is shown and what is
	     pushed down the same box. -->
	<div
		{@attach attachRow}
		class={cn('grid w-full', fixed && 'sticky top-0 z-[var(--z-sticky,30)]')}
		style:grid-template-rows="{row.get()}fr"
		style:overflow={overflow.get()}
	>
		<div class="min-h-0">
			<div
				{@attach attachBanner}
				style:opacity={shown.get()}
				style:pointer-events={shown.get() > 0.5 ? 'auto' : 'none'}
				style:transform-origin="top"
			>
				{@render children()}
			</div>
		</div>
	</div>
{/if}
