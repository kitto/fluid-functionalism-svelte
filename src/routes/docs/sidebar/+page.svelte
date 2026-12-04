<!-- Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. A collapsible group's rows sit in
	// SidebarGroupContent, which is what folds (DIVERGENCES.md, sidebar).
	// PENDING(sidebar-blocks): the header, footer and topbar here are local stand-ins for the
	// sidebar-workspace-header, sidebar-search-field, sidebar-user-footer and
	// sidebar-inset-topbar blocks, which are not ported yet. The Playground, Header & footer,
	// Callouts, Inside a dialog, No icon rail version? and Functional and perfectly aligned
	// sections wait for those blocks and the playgrounds.
	import { MediaQuery } from 'svelte/reactivity';
	import {
		SidebarProvider,
		Sidebar,
		SidebarInset,
		SidebarHeader,
		SidebarContent,
		SidebarFooter,
		SidebarGroup,
		SidebarGroupLabel,
		SidebarGroupAction,
		SidebarGroupActions,
		SidebarGroupContent,
		SidebarInput,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuAction,
		SidebarMenuActions,
		SidebarMenuBadge,
		SidebarMenuSub,
		SidebarMenuSubItem,
		SidebarMenuSubButton,
	} from '#lib/components/ui/sidebar/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { spring } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { SIDEBAR_MENU_POPUP } from '#lib/sidebar-menu-grid.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		providerProps,
		sidebarProps,
		sectionProps,
		level1Props,
		level2Props,
	} from '#lib/docs/api/sidebar.js';
	import {
		AI_NAV,
		AI_THREADS,
		AI_WORKSPACE,
		WIKI_PRIVATE,
		WIKI_RECENT,
		WIKI_SHARED,
	} from './example-data.js';
	import { nestingCode, actionsCode } from './code.js';
	import PeekAwareTrigger from './peek-aware-trigger.svelte';

	const SHELL_HEIGHT = 'h-[560px] md:h-[640px]';
	const icons = useIcons();
	const iconSize = $derived(useSize().icon);

	// True below the sidebar's own 768px default breakpoint. The previews run inside bounded
	// frames, so each pins `mobileBreakpoint={0}` to stay a rail and asks this instead, so the
	// frame can spend its width on the rail alone. Svelte: upstream's useNarrowFrame.
	const narrowQuery = new MediaQuery('(max-width: 767px)', false);
	const narrow = $derived(narrowQuery.current);

	// The layout examples render the product nav flat.
	let layoutCurrent = $state(AI_NAV[0].label);

	// Recent's branches start open (level 2 on show); Private's and Shared's start closed. No
	// page is selected until the visitor picks one.
	let nestingOpen = $state<Record<string, boolean>>({ Today: true, Yesterday: true });
	let nestingCurrent = $state('');

	// The collapse previews' own open state.
	let hoverOpen = $state(true);
	let clickOpen = $state(false);
</script>

<!-- Bounded app-shell frame every preview runs inside — the provider fills it instead of the
     viewport. -->
{#snippet shellFrame(content: import('svelte').Snippet, heightClass: string = SHELL_HEIGHT)}
	<div class="relative flex w-full overflow-hidden bg-background {heightClass}">
		{@render content()}
	</div>
{/snippet}

<!-- The header's brand row and search field: a letter tile and the workspace name, then a
     search field on the rows' rhythm. -->
{#snippet demoHeader()}
	{@const SearchIcon = icons.search}
	<SidebarHeader>
		<SidebarMenu aria-label="Workspace">
			<SidebarMenuItem>
				<SidebarMenuButton aria-label="{AI_WORKSPACE} workspace">
					<span
						aria-hidden="true"
						class="-ml-0.5 flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-foreground text-[11px] text-background"
						style:font-variation-settings={fontWeights.semibold}>A</span
					>
					<span
						class="min-w-0 truncate text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] text-foreground"
						style:font-variation-settings={fontWeights.semibold}>{AI_WORKSPACE}</span
					>
				</SidebarMenuButton>
			</SidebarMenuItem>
		</SidebarMenu>
		<div class="group/search relative">
			<SearchIcon
				size={iconSize}
				strokeWidth={1.5}
				class="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground"
			/>
			<SidebarInput placeholder="Search…" aria-label="Search" class="pl-8 pr-12" />
			<KeyCaps
				keys="⌘K"
				class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-80 group-hover/search:opacity-100 group-focus-within/search:opacity-100"
			/>
		</div>
	</SidebarHeader>
{/snippet}

<!-- The footer's user row: avatar, name, and a menu that opens upward. -->
{#snippet demoFooter()}
	{@const ChevronsUpDown = icons['chevrons-up-down']}
	<SidebarFooter>
		<SidebarMenu aria-label="User">
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownTrigger>
						{#snippet render(props)}
							<SidebarMenuButton {...props} aria-label="Open user menu">
								<span
									aria-hidden="true"
									class="-ml-0.5 -mr-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] text-muted-foreground outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
									>AL</span
								>
								<span class="min-w-0 truncate text-[13px] text-foreground">Ada Lovelace</span>
								<span class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center">
									<ChevronsUpDown size={16} strokeWidth={1.5} class="text-muted-foreground" />
								</span>
							</SidebarMenuButton>
						{/snippet}
					</DropdownTrigger>
					<DropdownContent class={SIDEBAR_MENU_POPUP} side="top" align="start" sideOffset={6}>
						<MenuItem index={0} icon={icons.user} label="Profile" onSelect={() => {}} />
						<MenuItem index={1} icon={icons.settings} label="Settings" onSelect={() => {}} />
						<MenuItem index={2} icon={icons['arrow-left']} label="Log out" onSelect={() => {}} />
					</DropdownContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	</SidebarFooter>
{/snippet}

<!-- The main region's topbar. While the sidebar is only peeked the trigger hides (the overlay
     covers it anyway); after a pin it fades back in slightly late. -->
{#snippet topbar(title?: string)}
	<header class="flex h-12 shrink-0 items-center gap-2 px-1.5">
		<PeekAwareTrigger />
		{#if title}<span class="text-[13px] text-muted-foreground">{title}</span>{/if}
	</header>
{/snippet}

<!-- A chevron-right glyph in an action-sized slot, sprung 90° to point down while open; at
     rest an open row hides it, hover or focus reveals it. -->
{#snippet branchChevron(isOpen: boolean)}
	{@const ChevronRight = icons['chevron-right']}
	<span class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center">
		<span
			class="inline-flex"
			{@attach motion(() => ({ animate: { rotate: isOpen ? 90 : 0 }, transition: spring.fast }))}
		>
			<ChevronRight
				size={16}
				strokeWidth={1.5}
				class="text-muted-foreground transition-opacity duration-80 {isOpen
					? 'opacity-0 group-hover/parent-row:opacity-100 group-focus-within/parent-row:opacity-100'
					: 'opacity-100'}"
			/>
		</span>
	</span>
{/snippet}

<!-- Standard demo shell: rail and main together, for the examples about that relationship. -->
{#snippet demoShell(variant: 'sidebar' | 'floating' | 'inset')}
	{#snippet content()}
		<SidebarProvider
			class="h-full min-h-0"
			persist={false}
			mobileBreakpoint={0}
			width={narrow ? '11rem' : undefined}
		>
			<Sidebar {variant} class="h-full">
				{@render demoHeader()}
				<SidebarContent>
					<SidebarGroup collapsible>
						<SidebarGroupLabel>Workspace</SidebarGroupLabel>
						<SidebarGroupContent>
							<SidebarMenu>
								{#each AI_NAV as item (item.label)}
									<SidebarMenuItem>
										<SidebarMenuButton
											icon={icons[item.icon]}
											isActive={item.label === layoutCurrent}
											onclick={() => (layoutCurrent = item.label)}
										>
											{item.label}
										</SidebarMenuButton>
									</SidebarMenuItem>
								{/each}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
				{@render demoFooter()}
			</Sidebar>
			<!-- The floating card sits in a p-2 gutter — pad the main region's top so its
			     header lines up with the card's. -->
			<SidebarInset class={variant === 'floating' ? 'min-h-0 pt-2' : 'min-h-0'}>
				{@render topbar()}
			</SidebarInset>
		</SidebarProvider>
	{/snippet}
	{@render shellFrame(content)}
{/snippet}

<!-- Rail-only shell: on a phone the mock main region is dropped and the rail takes the whole
     frame. -->
{#snippet railShell(inner: import('svelte').Snippet)}
	{#snippet content()}
		<SidebarProvider
			class="h-full min-h-0"
			persist={false}
			mobileBreakpoint={0}
			width={narrow ? '100%' : undefined}
		>
			<Sidebar collapsible="none" class="h-full">
				{@render inner()}
			</Sidebar>
			{#if !narrow}
				<SidebarInset class="min-h-0">{@render topbar()}</SidebarInset>
			{/if}
		</SidebarProvider>
	{/snippet}
	{@render shellFrame(content)}
{/snippet}

{#snippet branch(item: (typeof WIKI_PRIVATE)[number])}
	{@const isOpen = !!nestingOpen[item.label]}
	<SidebarMenuItem>
		<SidebarMenuButton
			class="group/parent-row"
			icon={icons[item.icon]}
			onclick={() => (nestingOpen = { ...nestingOpen, [item.label]: !nestingOpen[item.label] })}
			aria-expanded={isOpen}
			style="--row-gutter: var(--row-gutter-hover)"
			label={item.label}
		>
			<!-- Svelte: the text goes in `label` when an element follows it. -->
			{@render branchChevron(isOpen)}
		</SidebarMenuButton>
		<SidebarMenuSub open={isOpen}>
			{#each item.children as child (child.label)}
				<SidebarMenuSubItem>
					<SidebarMenuSubButton
						href="#"
						icon={icons[child.icon]}
						isActive={child.label === nestingCurrent}
						onclick={(event: MouseEvent) => {
							event.preventDefault();
							nestingCurrent = child.label;
						}}
					>
						{child.label}
					</SidebarMenuSubButton>
				</SidebarMenuSubItem>
			{/each}
		</SidebarMenuSub>
	</SidebarMenuItem>
{/snippet}

<!-- One wiki, three sections, one per state: Private folded to its label, Shared open with its
     branches closed, Recent fully open down to level 2. -->
{#snippet nestingInner()}
	{@render demoHeader()}
	<SidebarContent>
		{#each [{ label: 'Private', rows: WIKI_PRIVATE, open: false }, { label: 'Shared', rows: WIKI_SHARED, open: true }, { label: 'Recent', rows: WIKI_RECENT, open: true }] as section (section.label)}
			<SidebarGroup collapsible defaultOpen={section.open}>
				<SidebarGroupLabel>{section.label}</SidebarGroupLabel>
				<SidebarGroupContent>
					<SidebarMenu>
						{#each section.rows as item (item.label)}{@render branch(item)}{/each}
					</SidebarMenu>
				</SidebarGroupContent>
			</SidebarGroup>
		{/each}
	</SidebarContent>
{/snippet}

<!-- Actions & badges: status dots, counts, and the hover-revealed action cluster (branch /
     share / overflow menu, tooltipped) on every thread. -->
{#snippet actionsInner()}
	{@const Plus = icons.plus}
	{@const Sliders = icons['sliders-horizontal']}
	{@const Corner = icons['corner-down-right']}
	{@const Link = icons.link}
	{@const More = icons['more-vertical']}
	{@render demoHeader()}
	<SidebarContent>
		<SidebarGroup collapsible>
			<SidebarGroupLabel>Threads</SidebarGroupLabel>
			<SidebarGroupActions>
				<Tooltip content="New thread" side="top">
					{#snippet children(props)}
						<SidebarGroupAction {...props} aria-label="New thread"><Plus /></SidebarGroupAction>
					{/snippet}
				</Tooltip>
				<Tooltip content="Filter threads" side="top">
					{#snippet children(props)}
						<SidebarGroupAction {...props} aria-label="Filter threads"
							><Sliders /></SidebarGroupAction
						>
					{/snippet}
				</Tooltip>
			</SidebarGroupActions>
			<SidebarGroupContent>
				<SidebarMenu>
					<!-- "active" implies the row-active treatment — mapped to "unread" here (same
					     filled dot) so no page reads as selected in this example. -->
					{#each AI_THREADS as thread (thread.label)}
						<SidebarMenuItem>
							<SidebarMenuButton status={thread.status === 'active' ? 'unread' : thread.status}>
								{thread.label}
							</SidebarMenuButton>
							<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
							<SidebarMenuActions showOnHover>
								<Tooltip content="Branch thread" side="top">
									{#snippet children(props)}
										<SidebarMenuAction {...props} aria-label="Branch thread"
											><Corner /></SidebarMenuAction
										>
									{/snippet}
								</Tooltip>
								<Tooltip content="Share thread" side="top">
									{#snippet children(props)}
										<SidebarMenuAction {...props} aria-label="Share thread"
											><Link /></SidebarMenuAction
										>
									{/snippet}
								</Tooltip>
								<DropdownMenu>
									<DropdownTrigger>
										{#snippet render(props)}
											<SidebarMenuAction {...props} aria-label="More options"
												><More /></SidebarMenuAction
											>
										{/snippet}
									</DropdownTrigger>
									<DropdownContent class="min-w-[240px] w-[240px]" align="start" sideOffset={4}>
										<MenuItem index={0} icon={icons.pencil} label="Rename" onSelect={() => {}} />
										<MenuItem index={1} icon={icons.x} label="Delete" onSelect={() => {}} />
									</DropdownContent>
								</DropdownMenu>
							</SidebarMenuActions>
						</SidebarMenuItem>
					{/each}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	</SidebarContent>
	{@render demoFooter()}
{/snippet}

<!-- Resize, collapse & peek: an inset shell whose rail collapses and peeks. -->
{#snippet collapsePreview(peek: 'hover' | 'click')}
	{#snippet content()}
		<SidebarProvider
			class="h-full min-h-0"
			persist={false}
			mobileBreakpoint={0}
			width={narrow ? '11rem' : undefined}
			{peek}
			open={peek === 'hover' ? hoverOpen : clickOpen}
			onOpenChange={(next: boolean) => {
				if (peek === 'hover') hoverOpen = next;
				else clickOpen = next;
			}}
		>
			<Sidebar variant="inset" class="h-full">
				{@render demoHeader()}
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupLabel>Threads</SidebarGroupLabel>
						<SidebarMenu>
							{#each AI_THREADS.slice(0, 5) as thread (thread.label)}
								<SidebarMenuItem>
									<SidebarMenuButton status={thread.status}>{thread.label}</SidebarMenuButton>
									<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
								</SidebarMenuItem>
							{/each}
						</SidebarMenu>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>
			<SidebarInset class="min-h-0">{@render topbar()}</SidebarInset>
		</SidebarProvider>
	{/snippet}
	{@render shellFrame(content, 'aspect-square')}
{/snippet}

<DocPage
	title="Sidebar"
	description="A sidebar built from composable parts. Drag its edge to resize, collapse it away, and on mobile it becomes a drawer."
	slug="sidebar"
>
	<DocSection title="Layouts">
		<p class="text-site-body text-muted-foreground">
			3 layout options: <code>sidebar</code> default,
			<code>floating</code> to elevate the sidebar in a higher surface,
			<code>inset</code> to make your content stand out.
		</p>
		<ComponentPreview padding="none" minHeightClass={SHELL_HEIGHT} hideHeader caption="Sidebar">
			{@render demoShell('sidebar')}
		</ComponentPreview>
		<ComponentPreview padding="none" minHeightClass={SHELL_HEIGHT} hideHeader caption="Floating">
			{@render demoShell('floating')}
		</ComponentPreview>
		<ComponentPreview padding="none" minHeightClass={SHELL_HEIGHT} hideHeader caption="Inset">
			{@render demoShell('inset')}
		</ComponentPreview>
	</DocSection>

	<DocSection title="Nesting">
		<p class="text-site-body text-muted-foreground">
			2 levels of nesting, one section level and one parent level.
		</p>
		<ComponentPreview code={nestingCode} padding="none" minHeightClass={SHELL_HEIGHT}>
			{@render railShell(nestingInner)}
		</ComponentPreview>
	</DocSection>

	<DocSection title="Actions & badges">
		<p class="text-site-body text-muted-foreground">
			Add badge indicator and up to 3 actions. Actions show on hover so the label keeps maximum
			readability.
		</p>
		<ComponentPreview code={actionsCode} padding="none" minHeightClass={SHELL_HEIGHT}>
			{@render railShell(actionsInner)}
		</ComponentPreview>
	</DocSection>

	<DocSection title="Resize, collapse & peek">
		<p class="text-site-body text-muted-foreground">
			Drag to resize, click to collapse, or press <code>[</code> key. Open sidebar on
			<code>click</code> or <code>hover</code>.
		</p>
		<ComponentPreview padding="none" hideHeader caption="On hover">
			<div class="relative w-full self-stretch">{@render collapsePreview('hover')}</div>
		</ComponentPreview>
		<ComponentPreview padding="none" hideHeader caption="On click">
			<div class="relative w-full self-stretch">{@render collapsePreview('click')}</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — SidebarProvider">
		<PropsTable props={providerProps} />
	</DocSection>

	<DocSection title="API Reference — Sidebar">
		<PropsTable props={sidebarProps} />
	</DocSection>

	<DocSection title="API Reference — Sections">
		<PropsTable props={sectionProps} />
	</DocSection>

	<DocSection title="API Reference — Content level 1">
		<PropsTable props={level1Props} />
	</DocSection>

	<DocSection title="API Reference — Content level 2">
		<PropsTable props={level2Props} />
	</DocSection>
</DocPage>
