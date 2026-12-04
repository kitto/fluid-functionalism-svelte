<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (SidebarPreview) -->
<script lang="ts">
	/**
	 * Svelte: the user row has no photo. Upstream's is the author's, which this port doesn't
	 * copy (as in the right panel's credit); a plain circle holds its place. The Base UI
	 * flavor's Sidebar, where upstream follows the site's flavor setting.
	 */
	import { MediaQuery } from 'svelte/reactivity';
	import {
		SidebarProvider,
		Sidebar,
		SidebarContent,
		SidebarGroup,
		SidebarGroupLabel,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuBadge,
		SidebarHeader,
		SidebarFooter,
		SidebarInput,
		SidebarInset,
	} from '#lib/components/ui/sidebar/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { useIcon, useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import { SIDEBAR_THREADS } from '../demo-data.js';

	const icons = useIcons();
	const searchIcon = useIcon('search');
	// One card, two ways to spend its width: beside the main region on a
	// desktop, and rail-only on a phone, where 12rem of rail would leave the
	// main region an 83px sliver that shows nothing.
	// Svelte: upstream's useNarrowFrame.
	const narrowQuery = new MediaQuery('(max-width: 767px)', false);
	const narrow = $derived(narrowQuery.current);
	// The app frame rounds with the Radius setting, like the site's cards.
	const shape = useShape();
	// Skips index 1: it shares a prefix with index 0 and the two
	// truncate to the same string in a 12rem rail.
	const threads = [SIDEBAR_THREADS[0], SIDEBAR_THREADS[2], SIDEBAR_THREADS[3], SIDEBAR_THREADS[4]];
</script>

<div
	class={cn(
		'flex h-[460px] w-full max-w-[620px] overflow-hidden border border-border bg-background',
		shape.container,
	)}
>
	<!-- A whole app shell in miniature — workspace row, a thread list with
	     the status-dot treatment, a user row, and the main region beside it.
	     collapsible="none" keeps it static: it never becomes the
	     full-viewport drawer on phones. -->
	<SidebarProvider
		class="h-full min-h-0"
		persist={false}
		shortcut={null}
		width={narrow ? '100%' : '14rem'}
	>
		<Sidebar collapsible="none" variant="inset" class="h-full">
			<SidebarHeader>
				<SidebarMenu size="compact" aria-label="Workspace">
					<SidebarMenuItem>
						<SidebarMenuButton>
							<span
								class="flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground text-[10px] text-background"
								style:font-variation-settings={fontWeights.semibold}
							>
								A
							</span>
							<span
								class="min-w-0 truncate text-foreground"
								style:font-variation-settings={fontWeights.semibold}
							>
								Acme Inc
							</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>

				<!-- Search and New read as one block — no gap between them — and
				     each shortcut is revealed by its own row rather than sitting
				     there at rest. Pinned compact so SidebarInput takes its height
				     and type from the ladder, the same step the rows use, instead
				     of being hand-sized to match them. -->
				<SizeProvider size="compact">
					{@const SearchIcon = searchIcon()}
					<div class="flex flex-col">
						<div class="group/search relative">
							<SearchIcon
								size={14}
								strokeWidth={1.5}
								class="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground"
							/>
							<SidebarInput placeholder="Search" aria-label="Search threads" class="pl-8 pr-11" />
							<KeyCaps
								keys="⌘K"
								class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-80 group-hover/search:opacity-100 group-focus-within/search:opacity-100"
							/>
						</div>

						<SidebarMenu size="compact" aria-label="Create">
							<SidebarMenuItem>
								<SidebarMenuButton icon={icons.plus} label="New thread">
									<span
										class="ml-auto inline-flex opacity-0 transition-opacity duration-80 group-hover/menu-item:opacity-100 group-focus-within/menu-item:opacity-100"
									>
										<KeyCaps keys="⌘N" />
									</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</div>
				</SizeProvider>
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupLabel>Threads</SidebarGroupLabel>
					<SidebarMenu size="compact">
						{#each threads as thread (thread.label)}
							<SidebarMenuItem>
								<SidebarMenuButton status={thread.status} label={thread.label} />
								{#if thread.badge}<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>{/if}
							</SidebarMenuItem>
						{/each}
					</SidebarMenu>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu size="compact" aria-label="User">
					<SidebarMenuItem>
						<SidebarMenuButton>
							<span
								aria-hidden="true"
								class="size-5 shrink-0 rounded-full bg-muted outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
							></span>
							<span class="min-w-0 truncate text-foreground">Micka Touillaud</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>

		<!-- Blank on purpose — skeleton furniture competed with the rail. -->
		{#if !narrow}<SidebarInset class="min-h-0" />{/if}
	</SidebarProvider>
</div>
