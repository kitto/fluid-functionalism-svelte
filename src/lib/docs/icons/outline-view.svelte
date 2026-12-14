<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (OutlineView) -->
<script lang="ts">
	/** An icon's outline as a vector editor shows it: the path at hairline
	 *  weight, each curve's control points on their handles, and the anchor
	 *  points, square, on top, all in white. Sized like the canvas it covers. */
	import type { Outline, Pt } from './path-inspect.js';

	let { outline, class: className }: { outline: Outline; class: string } = $props();

	const points = $derived.by(() => {
		const handles: [Pt, Pt][] = [];
		const controls: Pt[] = [];
		const anchors = new Map<string, Pt>();
		const anchor = (p: Pt) => anchors.set(`${p[0].toFixed(2)},${p[1].toFixed(2)}`, p);
		for (const s of outline.segments) {
			anchor(s.to);
			if (s.kind === 'C') {
				handles.push([s.from, s.c1], [s.to, s.c2]);
				controls.push(s.c1, s.c2);
			}
		}
		return { handles, controls, anchors: [...anchors.values()] };
	});
	const A = 0.32; // anchor square, in canvas units
	const C = 0.17; // control point radius
</script>

<svg viewBox="0 0 24 24" class={className} fill="none" aria-hidden="true" overflow="visible">
	<path d={outline.d} stroke="#fff" stroke-width={1} vector-effect="non-scaling-stroke" />
	<g stroke="#fff" stroke-width={1} vector-effect="non-scaling-stroke">
		{#each points.handles as [a, b], k (k)}
			<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} vector-effect="non-scaling-stroke" />
		{/each}
	</g>
	{#each points.controls as c, k (k)}
		<circle cx={c[0]} cy={c[1]} r={C} fill="#fff" />
	{/each}
	{#each points.anchors as p, k (k)}
		<rect
			x={p[0] - A / 2}
			y={p[1] - A / 2}
			width={A}
			height={A}
			fill="#000"
			stroke="#fff"
			stroke-width={1}
			vector-effect="non-scaling-stroke"
		/>
	{/each}
</svg>
