<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SizesTile) -->
<script lang="ts" module>
	// ── One row of icons at every size ───────────────────────────

	// More than the widest tile can hold at the smallest size: each row runs
	// off the tile's edge.
	const SHEET: string[] = [
		'search',
		'shield-check',
		'bell',
		'folder',
		'user',
		'scan-search',
		'trash',
		'calendar',
		'mail',
		'clipboard-check',
		'home',
		'settings',
		'heart',
		'star',
		'lock',
		'globe',
		'clock',
		'image',
		'inbox',
		'message-circle',
		'mic',
		'monitor',
		'moon',
		'sun',
		'paperclip',
		'pencil',
		'play',
		'rocket',
		'share',
		'sparkles',
		'thumbs-up',
		'users',
		'eye',
		'credit-card',
		'code',
		'copy',
		'link',
		'list',
		'keyboard',
		'lightbulb',
		'brain',
		'git-branch',
		'info',
		'paintbrush',
		'pipette',
		'refresh',
		'shapes',
		'sliders-horizontal',
	];
	const SHEET_SIZES = [12, 16, 20, 24, 32, 48];
</script>

<script lang="ts">
	// Svelte: SizesRow is the snippet below.
	import { useAllIcons, useTileRadius } from './sections.svelte.js';

	const icons = useAllIcons();
	const radius = useTileRadius();
	// A set without some of these leaves them out: the row stays a row.
	const sheet = $derived(SHEET.filter((slot) => icons[slot]));
</script>

<!-- One size's row, running past the tile: the icons never wrap, and the
     tile cuts the first one that doesn't fit at its edge, so the row reads
     as going on. -->
{#snippet sizesRow(px: number)}
	<div
		class="flex items-center [&>svg]:shrink-0"
		style:column-gap="{px * 0.9}px"
		style:height="{px}px"
	>
		{#each sheet as slot (slot)}
			{@const Icon = icons[slot]}
			<Icon size={px} strokeWidth={1.5} />
		{/each}
	</div>
{/snippet}

<div
	style:border-radius={radius.tile}
	class="flex flex-col justify-center gap-5 overflow-hidden border border-border bg-background p-8 md:col-span-2"
>
	{#each SHEET_SIZES as px (px)}
		{@render sizesRow(px)}
	{/each}
</div>
