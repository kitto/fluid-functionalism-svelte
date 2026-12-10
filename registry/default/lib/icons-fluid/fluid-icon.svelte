<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/icons-fluid.tsx @ d26eb157 (makeIcon's FluidIcon) -->
<script lang="ts" module>
	export type Layer = { m: string; o?: 1 };
	export type Glyph = { s?: Layer[]; b: Layer[]; r?: Layer[] };

	// Keyed by string, not ShapeVariant: older copies of shape-context have no
	// "sharp", and an unknown style falls back to Rounded's drawing.
	const CORNERS: Record<string, 's' | 'b' | 'r'> = { sharp: 's', rounded: 'b', pill: 'r' };
	const CAPS = {
		s: { linecap: 'butt', linejoin: 'miter' },
		b: { linecap: 'round', linejoin: 'round' },
		r: { linecap: 'round', linejoin: 'round' },
	} as const;
	/** Clear space an upper layer knocks out of the ones under it, in strokes. */
	const CUT = 5;
</script>

<script lang="ts">
	import { useShape } from '#lib/shape-context/index.js';

	let {
		glyph,
		size = 24,
		strokeWidth = 1.5,
		class: className,
	}: { glyph: Glyph; size?: number; strokeWidth?: number; class?: string } = $props();

	const uid = $props.id();
	const id = `ff${uid.replace(/[^a-zA-Z0-9]/g, '')}`;
	const shape = useShape();
	const corner = $derived(CORNERS[shape.variant] ?? 'b');
	const layers = $derived(glyph[corner] ?? glyph.b);
</script>

<svg
	viewBox="0 0 24 24"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width={strokeWidth}
	stroke-linecap={CAPS[corner].linecap}
	stroke-linejoin={CAPS[corner].linejoin}
	aria-hidden="true"
	class={className}
	style:--sw="{strokeWidth}px"
>
	{#each layers as { m }, i (i)}
		{@const above = layers.slice(i + 1)}
		{#if !above.length}
			<g>{@html m}</g>
		{:else}
			<g>
				<mask id="{id}-{i}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
					<rect width="24" height="24" fill="white" stroke="none" />
					{#each above as l, k (k)}
						<g
							stroke="black"
							fill={l.o ? 'black' : 'none'}
							style:stroke-width={l.o ? 'var(--sw)' : `calc(var(--sw) * ${CUT})`}
						>
							{@html l.m}
						</g>
					{/each}
				</mask>
				<g mask="url(#{id}-{i})">{@html m}</g>
			</g>
		{/if}
	{/each}
</svg>
