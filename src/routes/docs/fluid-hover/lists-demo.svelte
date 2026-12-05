<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ 033f95e7 (ListsDemo, ListsCallouts) -->
<script lang="ts" module>
	// Three callouts around the sidebar, one per case. The arrows are measured
	// against the real rows on mount and on resize, so they land where the rows
	// are rather than where a hand-tuned number says they should be.
	const CANVAS_W = 640;
	const CANVAS_H = 400;
	const SIDEBAR_LEFT = 200;
	const SIDEBAR_TOP = 16;
	const SIDEBAR_W = 260;
	const LABEL_W = 140;
	/** Arrows stop this far outside the sidebar frame, never inside it. */
	const ARROW_GAP = 6;
	const ANNOTATION_BLUE = 'var(--focus-ring, #6B97FF)';

	type Callout = {
		key: string;
		title: string;
		line: string;
		color: string;
		/** Which side of the sidebar the label sits on. Its vertical position
		 *  follows the target, so the arrow is short and level. */
		side: 'left' | 'right';
		/** Row labels the arrow points at: the arrow ends level with the mean of
		 *  their centers, just outside the frame. */
		targets: string[];
	};

	const CALLOUTS: Callout[] = [
		{
			key: 'one',
			title: '1 list',
			line: 'Children ride with their parent.',
			color: ANNOTATION_BLUE,
			side: 'left',
			targets: ['Today', 'Yesterday'],
		},
		{
			key: 'skip',
			title: 'Skipped',
			line: 'Disabled rows are passed over.',
			color: ANNOTATION_BLUE,
			side: 'right',
			targets: ['Knowledge'],
		},
		{
			key: 'two',
			title: 'New list',
			line: 'A divider means a different kind.',
			color: ANNOTATION_BLUE,
			side: 'left',
			targets: ['Profile', 'Log out'],
		},
	];

	const LABEL_LEFT = { left: 14, right: SIDEBAR_LEFT + SIDEBAR_W + 40 } as const;

	/** A quadratic curve from `s` to `e`, bowed by `curve` px off the chord. */
	function arrowPath(s: { x: number; y: number }, e: { x: number; y: number }, curve: number) {
		const dx = e.x - s.x;
		const dy = e.y - s.y;
		const len = Math.hypot(dx, dy) || 1;
		const cx = (s.x + e.x) / 2 + (-dy / len) * curve;
		const cy = (s.y + e.y) / 2 + (dx / len) * curve;
		const f = (n: number) => Math.round(n * 10) / 10;
		return `M${f(s.x)},${f(s.y)} Q${f(cx)},${f(cy)} ${f(e.x)},${f(e.y)}`;
	}

	// Svelte: the row's text repeats once per copy the label draws (a ghost for the weight, the
	// visible text, and the hidden source of a text-only snippet), with whitespace between, so
	// any run of repeats folds to one, where upstream folds a single adjacent pair.
	function rowLabel(el: Element) {
		const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
		return text.replace(/^(.+?)(?: \1)*$/, '$1');
	}
</script>

<script lang="ts">
	// Svelte: ListsCallouts is part of this component, measuring from an attachment on the canvas.
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import ListsSidebar from './lists-sidebar.svelte';
	import { LISTS_CODE } from './code.js';

	const shape = useShape();
	// Per callout: the y the arrow points at and the label's near text edge,
	// both in canvas space, so the arrow starts a few px past the text.
	let ends = $state<Record<string, { y: number; edge: number }>>({});

	function measureCallouts(root: HTMLDivElement) {
		const measure = () => {
			const box = root.getBoundingClientRect();
			const buttons = [
				...root.querySelectorAll<HTMLElement>(
					'[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]',
				),
			];
			const next: Record<string, { y: number; edge: number }> = {};
			for (const c of CALLOUTS) {
				const rects = c.targets
					.map((label) => buttons.find((b) => rowLabel(b) === label))
					.filter((b): b is HTMLElement => !!b)
					.map((b) => b.getBoundingClientRect());
				if (rects.length === 0) continue;
				const y = rects.reduce((a, r) => a + r.top + r.height / 2, 0) / rects.length - box.top;
				// The glyphs' own extent, not any box: a flex item stretches to the
				// label's max width even when its balanced lines are shorter, so read
				// the line boxes of the text itself through a Range.
				const label = root.querySelector<HTMLElement>(`[data-callout="${c.key}"]`);
				const lines: DOMRect[] = [];
				for (const el of label ? [...label.children] : []) {
					const range = document.createRange();
					range.selectNodeContents(el);
					lines.push(...range.getClientRects());
				}
				const edge =
					lines.length > 0
						? (c.side === 'left'
								? Math.max(...lines.map((r) => r.right))
								: Math.min(...lines.map((r) => r.left))) - box.left
						: c.side === 'left'
							? LABEL_LEFT.left + LABEL_W
							: LABEL_LEFT.right;
				next[c.key] = { y, edge };
			}
			ends = next;
		};
		measure();
		// The flavored Sidebar mounts its rows after hydration and the canvas
		// itself never resizes, so watch the subtree for the rows arriving and
		// the rows for size changes (the sub-tree collapsing, a size step flip).
		const mo = new MutationObserver(measure);
		mo.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['data-state'],
		});
		const ro = new ResizeObserver(measure);
		ro.observe(root);
		for (const el of root.querySelectorAll('[data-sidebar="menu"]')) ro.observe(el);
		return () => {
			mo.disconnect();
			ro.disconnect();
		};
	}
</script>

<ComponentPreview code={LISTS_CODE} padding="none">
	<div class="w-full overflow-x-auto">
		<div
			{@attach measureCallouts}
			class="relative mx-auto shrink-0"
			style:width="{CANVAS_W}px"
			style:height="{CANVAS_H}px"
		>
			<div
				class={cn(
					'absolute h-[368px] overflow-hidden border border-border/60 bg-background',
					shape.container,
				)}
				style:left="{SIDEBAR_LEFT}px"
				style:top="{SIDEBAR_TOP}px"
				style:width="{SIDEBAR_W}px"
			>
				<ListsSidebar />
			</div>
			<svg
				class="pointer-events-none absolute inset-0"
				width={CANVAS_W}
				height={CANVAS_H}
				viewBox="0 0 {CANVAS_W} {CANVAS_H}"
				fill="none"
				aria-hidden="true"
			>
				<defs>
					<marker
						id="ff-lists-arrow"
						viewBox="0 0 12 12"
						markerWidth="12"
						markerHeight="12"
						refX="8.5"
						refY="6"
						orient="auto"
						markerUnits="userSpaceOnUse"
					>
						<path
							d="M3,2.5 L8.5,6 L3,9.5"
							fill="none"
							stroke="context-stroke"
							stroke-width={1.5}
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</marker>
				</defs>
				{#each CALLOUTS as c (c.key)}
					{@const end0 = ends[c.key]}
					{#if end0}
						<!-- Level with the target: from just past the label's text to just
						     outside the frame, with a small bow so it reads as drawn. -->
						{@const start =
							c.side === 'left' ? { x: end0.edge + 6, y: end0.y } : { x: end0.edge - 6, y: end0.y }}
						{@const end =
							c.side === 'left'
								? { x: SIDEBAR_LEFT - ARROW_GAP, y: end0.y }
								: { x: SIDEBAR_LEFT + SIDEBAR_W + ARROW_GAP, y: end0.y }}
						<path
							d={arrowPath(start, end, c.side === 'left' ? -6 : 6)}
							stroke={c.color}
							stroke-width={1.5}
							stroke-linecap="round"
							fill="none"
							marker-end="url(#ff-lists-arrow)"
						/>
					{/if}
				{/each}
			</svg>
			{#each CALLOUTS as c (c.key)}
				<!-- Sized to the text (up to LABEL_W), so the measured edge is the
				     longest line, not an empty column. The title line sits on the
				     arrow; the description hangs below. -->
				<div
					data-callout={c.key}
					class="pointer-events-none absolute flex flex-col items-start gap-0.5"
					style:left="{LABEL_LEFT[c.side]}px"
					style:width="max-content"
					style:max-width="{LABEL_W}px"
					style:top="{(ends[c.key]?.y ?? 0) - 9}px"
					style:visibility={ends[c.key] === undefined ? 'hidden' : undefined}
				>
					<span
						class="text-site-caption text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						{c.title}
					</span>
					<span class="text-balance text-[11px] leading-3.5 text-muted-foreground">{c.line}</span>
				</div>
			{/each}
		</div>
	</div>
</ComponentPreview>
