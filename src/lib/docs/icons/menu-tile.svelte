<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (MenuTile) -->
<script lang="ts" module>
	import type { IconName } from '#lib/icon-context/index.js';

	// ── Menu over a landscape ────────────────────────────────────

	const MENU: (IconName | null)[] = [
		'panel-left',
		'panel-right',
		null,
		'star',
		'pencil',
		'bell',
		null,
		'copy',
		'link',
		'folder',
		'corner-down-right',
		null,
		'settings',
	];

	const MENU_LABELS: Partial<Record<IconName, string>> = {
		'panel-left': 'Compare side by side',
		'panel-right': 'Open in Build',
		star: 'Favorite',
		pencil: 'Rename glyph',
		bell: 'Watch for changes',
		copy: 'Duplicate icon',
		link: 'Copy SVG',
		folder: 'Move to set…',
		'corner-down-right': 'Reply in review',
		settings: 'Settings',
	};

	// Svelte: each item's index, counted over the items alone (upstream counts as it renders).
	const INDEX = MENU.map((slot, i) =>
		slot === null ? -1 : MENU.slice(0, i).filter(Boolean).length,
	);
</script>

<script lang="ts">
	import { useIcons } from '#lib/icon-context/index.js';
	import { Dropdown, DropdownSeparator } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import Backdrop from './backdrop.svelte';
	import { useAccentArt } from './sections.svelte.js';

	const icons = useIcons();
	const art = useAccentArt();
</script>

<!-- Centred where it fits. A menu taller than the tile (a phone) starts
     from the top instead: it keeps its padding above and is cut at the bottom. -->
<Backdrop art={art()} class="flex justify-center p-6 [align-items:safe_center]">
	<div class="relative w-full max-w-[260px]">
		<Dropdown>
			{#each MENU as slot, i (slot ?? `sep-${i}`)}
				{#if slot === null}
					<DropdownSeparator />
				{:else}
					<MenuItem index={INDEX[i]} icon={icons[slot]} label={MENU_LABELS[slot] ?? slot} />
				{/if}
			{/each}
		</Dropdown>
	</div>
</Backdrop>
