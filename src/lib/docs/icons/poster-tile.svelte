<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (PosterTile) -->
<script lang="ts" module>
	import type { IconName } from '#lib/icon-context/index.js';

	// ── Words and icons as one line of type ──────────────────────

	const VERBS: [IconName, string][] = [
		['search', 'find'],
		['copy', 'copy'],
		['plus', 'add'],
		['pencil', 'edit'],
		['link', 'link'],
		['bell', 'notify'],
		['mail', 'send'],
		['lock', 'lock'],
		['heart', 'like'],
		['star', 'save'],
		['calendar', 'plan'],
		['folder', 'file'],
		['inbox', 'receive'],
		['message-circle', 'reply'],
		['globe', 'publish'],
		['image', 'frame'],
		['play', 'play'],
		['pause', 'pause'],
		['rotate-ccw', 'undo'],
		['check', 'finish'],
		['sliders-horizontal', 'adjust'],
		['users', 'share'],
		['rocket', 'ship'],
		['lightbulb', 'think'],
		['brain', 'learn'],
		['paintbrush', 'paint'],
		['pipette', 'pick'],
		['clock', 'wait'],
		['home', 'return'],
		['shield', 'protect'],
		['moon', 'dim'],
		['sun', 'brighten'],
		['monitor', 'present'],
		['skip-forward', 'skip'],
		['scaling', 'resize'],
		['info', 'explain'],
		['loader', 'load'],
		['corner-down-left', 'enter'],
		['x', 'close'],
	];

	// One more pass than the crop shows, so the bottom edge never runs dry.
	const POSTER = [...VERBS, ...VERBS];
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { typeClass } from '#lib/type-scale.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useTileRadius } from './sections.svelte.js';

	const icons = useIcons();
	const radius = useTileRadius();
</script>

<!-- Body type with 16px icons, the pairing the set has to hold up in, blown
     up 3.5x from the top-left corner. Scaled, the 48% measure runs to ~168%
     of the tile, so every line bleeds off the right edge like a crop of a
     wider poster. -->
<div
	class="relative aspect-[3/4] overflow-hidden bg-[#1c1c1c] py-8 pl-8 sm:py-10 sm:pl-10"
	style:border-radius={radius.tile}
>
	<p
		class={cn('w-[48%] origin-top-left scale-[3.5] [text-wrap:wrap]', typeClass('body'))}
		style:font-variation-settings={fontWeights.normal}
		style:color="#fff"
	>
		{#each POSTER as [slot, word], i (i)}
			{@const Icon = icons[slot]}
			<span class="whitespace-nowrap"
				><Icon
					size={16}
					strokeWidth={1.5}
					class="mr-1 inline-block -translate-y-px align-middle"
				/>{word}{i < POSTER.length - 1 ? ',' : '.'}</span
			>{' '}
		{/each}
	</p>
</div>
