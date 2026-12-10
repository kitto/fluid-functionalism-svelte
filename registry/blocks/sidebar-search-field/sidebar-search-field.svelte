<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/search-field.tsx @ d26eb157 (SidebarSearchField) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// The header's search field, on the menu rows' own rhythm. The leading icon
	// sits on the rows' 16px leading axis; pl-8 starts the text on the rows'
	// 32px text axis; and the shortcut chip waits at the trailing edge, revealed
	// on hover/focus — the placeholder owns the field at rest.
	// ---------------------------------------------------------------------------
	import { SidebarInput } from '#lib/components/ui/sidebar/index.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import type { SidebarSearchFieldProps } from './sidebar-search-field.js';

	let {
		placeholder = 'Search…',
		shortcut = '⌘K',
		value = $bindable(),
		ref = $bindable(null),
		...props
	}: SidebarSearchFieldProps = $props();

	const sizeClasses = useSize();
	const icons = useIcons();
	const SearchIcon = $derived(icons.search);
</script>

<div class="group/search relative">
	<SearchIcon
		size={sizeClasses.icon}
		strokeWidth={1.5}
		class="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground"
	/>
	<SidebarInput
		bind:value
		bind:ref
		{placeholder}
		aria-label="Search"
		class="pl-8 pr-12"
		{...props}
	/>
	{#if shortcut}
		<KeyCaps
			keys={shortcut}
			class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-80 group-hover/search:opacity-100 group-focus-within/search:opacity-100"
		/>
	{/if}
</div>
