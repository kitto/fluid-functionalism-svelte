<!-- Ported from mickadesign/fluid-functionalism app/components/bento-grid.tsx @ 6c7bfa59 (BentoGrid) -->
<script lang="ts">
	/**
	 * Svelte: the column count stays in the responsive classes. Upstream moves it into React
	 * state after hydration only so the cards can FLIP between layouts (the computed layout
	 * is the same); with no layout animation here the classes alone do it. No New badges
	 * yet: the release marks land with the changelog's, and none of the tiles drawn here is
	 * marked at this sha. The order is bento-order.ts's.
	 */
	import { cn } from '#lib/utils.js';
	import type { ComponentEntry } from '#lib/docs/components.js';
	import { previewMap } from './bento-previews/index.js';
	import { bentoOrder } from './bento-order.js';
	import BentoCard from './bento-card.svelte';
	import BentoTile from './bento-tile.svelte';
	import TileStage from './tile-stage.svelte';

	let { components }: { components: ComponentEntry[] } = $props();

	/**
	 * How many tiles render their live preview from the start (bands 1 and 2,
	 * the first screen at xl). The rest mount as they come within the stage's
	 * LAZY_MARGIN of the viewport.
	 */
	const EAGER_TILES = 5;

	/** Grid footprint per card size. The reveal-scroll wrapper is the grid
	 *  item, so it carries the span; the card inside fills it. */
	const sizeClasses: Record<string, string> = {
		large: 'md:col-span-2 md:row-span-2',
		medium: 'md:col-span-2',
		small: 'col-span-1',
	};

	/** Stage padding overrides, by slug (the default is px-6 py-16). */
	const STAGE_PADDING: Record<string, string> = {
		sidebar: 'px-4 py-8',
		table: 'px-6 py-6',
		'data-table': 'px-6 py-6',
		card: 'px-6 py-5',
		'command-menu': 'px-6 py-8',
		calendar: 'px-4 py-2',
	};

	const ordered = $derived.by(() => {
		const componentMap = new Map(components.map((c) => [c.slug, c]));
		return bentoOrder((slug) => slug in previewMap).flatMap(({ slug, side }) => {
			const entry = componentMap.get(slug);
			return entry && previewMap[slug] ? [{ entry, side }] : [];
		});
	});
	// An odd number of smalls leaves a half row at md: the last one fills it.
	const wideAtMd = $derived.by(() => {
		const smalls = ordered.filter(({ entry }) => (entry.gridSize ?? 'small') === 'small');
		return smalls.length % 2 === 1 ? smalls[smalls.length - 1]?.entry.slug : undefined;
	});
</script>

<div class="grid gap-3 bento-grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
	{#each ordered as { entry: c, side }, order (c.slug)}
		{@const Preview = previewMap[c.slug]}
		<!-- The wrapper is the grid item and the reveal-scroll section. The
		     card inside keeps its framer layout transform, which a CSS
		     animation on the same element would override. -->
		<div
			class={cn(
				'reveal-scroll flex',
				sizeClasses[c.gridSize ?? 'small'],
				side === 'right' && 'xl:col-start-2',
				c.slug === wideAtMd && 'md:col-span-2 xl:col-span-1',
			)}
		>
			<!-- Tall previews spend less of the row on stage padding: a whole
			     app shell, the command menu's panel, and the two medium tiles
			     that show a list (a 4-row table, 4 inline cards). -->
			<BentoCard
				slug={c.slug}
				name={c.name}
				class="min-w-0 flex-1"
				previewClassName={STAGE_PADDING[c.slug]}
			>
				<BentoTile>
					<!-- The component follows its card in (a nested
					     reveal-scroll runs half a range behind). It fills the
					     stage and re-centers, so previews lay out as before. -->
					<TileStage eager={order < EAGER_TILES}>
						<Preview />
					</TileStage>
				</BentoTile>
			</BentoCard>
		</div>
	{/each}
</div>
