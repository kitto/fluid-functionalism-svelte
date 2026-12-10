<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (IconsSections) -->
<script lang="ts">
	/** The sections in page order, each a display heading and its tiles. A page
	 *  adds its own in the slots: `hero` opens the page, `cornersEnd`, `gridEnd` and
	 *  `sizesEnd` close those sections, `end` follows the last one. */
	import type { Snippet } from 'svelte';
	import type { IconName } from '#lib/icon-context/index.js';
	import ComposerTile from './composer-tile.svelte';
	import CornersTile from './corners-tile.svelte';
	import KeylineTile from './keyline-tile.svelte';
	import MenuTile from './menu-tile.svelte';
	import PosterTile from './poster-tile.svelte';
	import SectionHeading from './section-heading.svelte';
	import SettingsTile from './settings-tile.svelte';
	import SidebarTile from './sidebar-tile.svelte';
	import SizesTile from './sizes-tile.svelte';
	import ToolbarTile from './toolbar-tile.svelte';
	import WeightScope from './weight-scope.svelte';
	import WeightsTile from './weights-tile.svelte';
	import { setSectionsStyle } from './sections.svelte.js';

	let {
		slots,
		keylineSlots,
		hero,
		cornersEnd,
		gridEnd,
		sizesEnd,
		end,
		headings = 'display',
	}: {
		slots: IconName[];
		/** The icons the keyline tile cycles, when not all of `slots`: the ones
		 *  drawn as vectors, so its inspect view has an outline to show. */
		keylineSlots?: IconName[];
		hero?: Snippet;
		cornersEnd?: Snippet;
		gridEnd?: Snippet;
		sizesEnd?: Snippet;
		end?: Snippet;
		/** "docs" sets the headings in the docs site's page-title style and
		 *  the call-to-action buttons smaller. */
		headings?: 'display' | 'docs';
	} = $props();

	setSectionsStyle(() => headings);
</script>

<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
	{@render hero?.()}
	<!-- Each section: its key visual, then a pair of real-UI tiles that
	     show it at work, blue and dark alternating. -->
	<SectionHeading id="the-set" title="3 styles: Sharp, Rounded or Pill" />
	<CornersTile />
	<ToolbarTile />
	<SidebarTile />
	{@render cornersEnd?.()}
	<!-- A page that sets the stroke can set the text weight with it: the
	     tiles below show icons and words thickening together. -->
	<SectionHeading title="Designed to match your boldness" />
	<WeightScope>
		<WeightsTile />
		<PosterTile />
		<MenuTile />
	</WeightScope>
	<SectionHeading title="Built for consistency" />
	<KeylineTile slots={keylineSlots ?? slots} pixels />
	<SettingsTile />
	<ComposerTile />
	{@render gridEnd?.()}
	<SectionHeading title="Crisp at 12px. Crisp at 48px" />
	<SizesTile />
	{@render sizesEnd?.()}
	{@render end?.()}
</div>
