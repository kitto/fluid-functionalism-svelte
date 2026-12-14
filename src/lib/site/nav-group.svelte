<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar.tsx @ d26eb157 (NavGroup) -->
<script lang="ts">
	import {
		SidebarGroup,
		SidebarGroupLabel,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuBadge,
	} from '#lib/components/ui/sidebar/index.js';
	import { useReleaseMarks } from '#lib/changelog/marks.svelte.js';
	import NewDot from './new-dot.svelte';

	interface NavEntry {
		slug: string;
		name: string;
		/** Announced, not built yet: a disabled row with a Soon badge. */
		soon?: boolean;
	}

	let {
		label,
		entries,
		pathname,
		ariaLabel,
	}: { label?: string; entries: NavEntry[]; pathname: string; ariaLabel: string } = $props();

	// Landed since the latest release and listed ahead of the next.
	const marks = useReleaseMarks();
</script>

<!-- A labelled group (System, Components) gets 16px above it instead of
     the group's 8px, so each section starts clear of the one before. -->
<SidebarGroup class={label ? 'pt-4' : undefined}>
	{#if label}
		<!-- Foreground, not the component's muted default: on the site the
		     group names are wayfinding, and the counts beside them stay muted. -->
		<SidebarGroupLabel class="text-foreground" {label}>
			<!-- Styled like the "⌘K" badge in the Search row, so the counts line
			     up in the same right-hand column. -->
			<span
				class="ml-auto flex h-5 min-w-5 items-center justify-center px-1 font-sans text-site-caption tabular-nums text-muted-foreground"
			>
				{entries.filter((e) => !e.soon).length}
			</span>
		</SidebarGroupLabel>
	{/if}
	<!-- A hairline under the label, from the name's first letter (the
	     label's 8px padding) to the count's last digit (12px in: the count
	     box's 4px padding on top), with 4px before the first row so its
	     hover fill clears the line. -->
	{#if label}<div aria-hidden="true" class="mb-1 ml-2 mr-3 h-px shrink-0 bg-border"></div>{/if}
	<SidebarMenu aria-label={ariaLabel}>
		{#each entries as entry (entry.slug)}
			{@const href = `/docs/${entry.slug}`}
			{#if entry.soon}
				<SidebarMenuItem>
					<SidebarMenuButton disabled label={entry.name} />
					<SidebarMenuBadge>Soon</SidebarMenuBadge>
				</SidebarMenuItem>
			{:else}
				<SidebarMenuItem>
					<SidebarMenuButton render="a" {href} isActive={pathname === href} label={entry.name}>
						{#if marks.isRecent(entry.slug)}<NewDot />{/if}
					</SidebarMenuButton>
				</SidebarMenuItem>
			{/if}
		{/each}
	</SidebarMenu>
</SidebarGroup>
