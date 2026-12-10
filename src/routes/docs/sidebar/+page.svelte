<!-- Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. A collapsible group's rows sit in
	// SidebarGroupContent, which is what folds (DIVERGENCES.md, sidebar).
	// PENDING(sidebar-docs): the Playground section waits for the playground port.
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
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { spring } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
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
	import { SettingsDialog } from '#lib/components/dialog-sidebar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { nestingCode, actionsCode, settingsDialogCode, alignmentCode } from './code.js';
	import {
		SidebarWorkspaceHeader,
		WorkspaceTile,
	} from '#lib/components/sidebar-workspace-header/index.js';
	import { SidebarUserFooter } from '#lib/components/sidebar-user-footer/index.js';
	import { SidebarSearchField } from '#lib/components/sidebar-search-field/index.js';
	import { SidebarInsetTopbar } from '#lib/components/sidebar-inset-topbar/index.js';
	import WorkspaceMenuItems from '#lib/docs/workspace-menu-items.svelte';
	import DemoCallout from './demo-callout.svelte';
	import FooterCalloutStack from './footer-callout-stack.svelte';
	import AlignmentPreview from './alignment-preview.svelte';
	import IconRailVsPeek from './icon-rail-vs-peek.svelte';

	const SHELL_HEIGHT = 'h-[560px] md:h-[640px]';
	const icons = useIcons();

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
	let settingsOpen = $state(false);

	// The stacked callouts' restock: emptying a pile brings it back a beat later. Svelte:
	// upstream's StackedCalloutPreview state, one entry per variant.
	type CalloutVariant = 'inline' | 'banner';
	let calloutRestock = $state<Record<CalloutVariant, number>>({ inline: 0, banner: 0 });
	let calloutHidden = $state<Record<CalloutVariant, boolean>>({ inline: false, banner: false });
	function restockCallouts(variant: CalloutVariant) {
		calloutHidden[variant] = true;
		setTimeout(() => {
			calloutRestock[variant] += 1;
			calloutHidden[variant] = false;
		}, 1600);
	}
</script>

<!-- Bounded app-shell frame every preview runs inside — the provider fills it instead of the
     viewport. -->
{#snippet shellFrame(content: import('svelte').Snippet, heightClass: string = SHELL_HEIGHT)}
	<div class="relative flex w-full overflow-hidden bg-background {heightClass}">
		{@render content()}
	</div>
{/snippet}

<!-- The header's brand row — the sidebar-workspace-header block, fed this page's workspace name
     and the shared switcher menu. -->
{#snippet demoHeaderRow()}
	<SidebarWorkspaceHeader name={AI_WORKSPACE} checkedIndex={0}>
		{#snippet tile()}<WorkspaceTile>A</WorkspaceTile>{/snippet}
		{#snippet menu()}<WorkspaceMenuItems />{/snippet}
	</SidebarWorkspaceHeader>
{/snippet}

<!-- Workspace menu + search — the header block every example shares. -->
{#snippet demoHeader()}
	<SidebarHeader>
		{@render demoHeaderRow()}
		<SidebarSearchField />
	</SidebarHeader>
{/snippet}

<!-- The footer's identity row: the sidebar-user-footer block. Svelte: an initials avatar,
     where upstream's twin of the block shows a photo. -->
{#snippet demoFooter()}
	<SidebarFooter>{@render demoFooterUser()}</SidebarFooter>
{/snippet}

{#snippet demoFooterUser()}
	<SidebarUserFooter name="Ada Lovelace">
		{#snippet avatar()}
			<span
				class="flex size-5 items-center justify-center rounded-full bg-muted-foreground text-[length:var(--fs-micro-compact,10px)] leading-[var(--lh-micro-compact,12px)] text-background"
				>A</span
			>
		{/snippet}
		{#snippet menu()}
			<MenuItem index={0} icon={icons.user} label="Profile" onSelect={() => {}} />
			<MenuItem index={1} icon={icons.settings} label="Settings" onSelect={() => {}} />
			<MenuItem index={2} icon={icons['arrow-left']} label="Log out" onSelect={() => {}} />
		{/snippet}
	</SidebarUserFooter>
{/snippet}

<!-- Header, footer & callout: the two ends of the rail, stacked vertically — every element on its
     own full-width row — against the horizontal packing that collapses the same pieces into icon
     buttons. -->
{#snippet headerFooterInner(vertical: boolean)}
	{@const Plus = icons.plus}
	{@const Search = icons.search}
	{@const Settings = icons.settings}
	<SidebarHeader>
		{#if vertical}
			{@render demoHeaderRow()}
			<!-- Search and the action rows are ONE block: the header's gap-2
			     separates it from the brand row, while inside it the search
			     field reads as the list's first row (menu row rhythm). -->
			<div class="flex flex-col gap-0.5">
				<SidebarSearchField />
				<SidebarMenu aria-label="Header actions">
					<SidebarMenuItem>
						<SidebarMenuButton icon={icons.plus} label="New thread">
							<!-- Shortcut chip, revealed on row hover — a labeled row
							     wants no tooltip. -->
							<span
								class="ml-auto inline-flex opacity-0 transition-opacity duration-80 group-hover/menu-item:opacity-100 group-focus-within/menu-item:opacity-100"
							>
								<KeyCaps keys="⇧⌘O" />
							</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</div>
		{:else}
			<div class="flex items-center gap-1 pr-1.5">
				<div class="min-w-0 flex-1">
					{@render demoHeaderRow()}
				</div>
				<TooltipGroup>
					<Tooltip content="Search" shortcut="⌘K" side="bottom">
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size="icon-compact"
								aria-label="Search"
								class="size-6 shrink-0"
							>
								<Search />
							</Button>
						{/snippet}
					</Tooltip>
					<Tooltip content="New thread" shortcut="⇧⌘O" side="bottom">
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size="icon-compact"
								aria-label="New thread"
								class="size-6 shrink-0"
							>
								<Plus />
							</Button>
						{/snippet}
					</Tooltip>
				</TooltipGroup>
			</div>
		{/if}
	</SidebarHeader>

	<SidebarContent>
		<SidebarGroup>
			<SidebarGroupLabel>Threads</SidebarGroupLabel>
			<SidebarMenu>
				{#each AI_THREADS.slice(0, 3) as thread (thread.label)}
					<SidebarMenuItem>
						<SidebarMenuButton status={thread.status}>{thread.label}</SidebarMenuButton>
					</SidebarMenuItem>
				{/each}
			</SidebarMenu>
		</SidebarGroup>
	</SidebarContent>

	<SidebarFooter>
		{#if !vertical}<DemoCallout variant="inline" />{/if}
		{#if vertical}
			<!-- Actions stack above the user row, so identity stays anchored
			     to the sidebar's outer edge — mirroring the brand row up top. -->
			<SidebarMenu aria-label="Footer actions">
				<SidebarMenuItem>
					<SidebarMenuButton icon={icons.settings}>Settings</SidebarMenuButton>
				</SidebarMenuItem>
				<SidebarMenuItem>
					<SidebarMenuButton icon={icons.lightbulb}>What's new</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
			{@render demoFooterUser()}
		{:else}
			<div class="flex items-center gap-1 pr-1.5">
				<div class="min-w-0 flex-1">
					{@render demoFooterUser()}
				</div>
				<Button variant="ghost" size="icon-compact" aria-label="Settings" class="size-6 shrink-0">
					<Settings />
				</Button>
			</div>
		{/if}
	</SidebarFooter>
{/snippet}

{#snippet headerFooterVertical()}{@render headerFooterInner(true)}{/snippet}
{#snippet headerFooterHorizontal()}{@render headerFooterInner(false)}{/snippet}

<!-- Stacked callouts: the footer pile as its own subject — hover fans the inline pile out,
     dismissing the front card promotes the next, and each card keeps its own step of the
     brand-blue ladder. Emptying the pile brings it back a beat later so the demo stays stocked. -->
{#snippet stackedCalloutInner(variant: CalloutVariant)}
	{@render demoHeader()}
	<SidebarContent>
		<SidebarGroup>
			<SidebarGroupLabel>Threads</SidebarGroupLabel>
			<SidebarMenu>
				{#each AI_THREADS.slice(0, 3) as thread (thread.label)}
					<SidebarMenuItem>
						<SidebarMenuButton status={thread.status}>{thread.label}</SidebarMenuButton>
						<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
					</SidebarMenuItem>
				{/each}
			</SidebarMenu>
		</SidebarGroup>
	</SidebarContent>
	<SidebarFooter>
		{#if !calloutHidden[variant]}
			{#key calloutRestock[variant]}
				<FooterCalloutStack {variant} onEmpty={() => restockCallouts(variant)} />
			{/key}
		{/if}
		{@render demoFooterUser()}
	</SidebarFooter>
{/snippet}

{#snippet stackedInline()}{@render stackedCalloutInner('inline')}{/snippet}
{#snippet stackedBanner()}{@render stackedCalloutInner('banner')}{/snippet}

<!-- The main region: a bare topbar with the trigger and an optional caption. -->
{#snippet topbar(title?: string)}
	<SidebarInsetTopbar>
		{#if title}<span class="text-[13px] text-muted-foreground">{title}</span>{/if}
	</SidebarInsetTopbar>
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
{#snippet railShell(inner: import('svelte').Snippet, heightClass: string = SHELL_HEIGHT)}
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
	{@render shellFrame(content, heightClass)}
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

	<DocSection title="Header & footer">
		<p class="text-site-body text-muted-foreground">
			Stack the header and footer content <code>vertically</code> or
			<code>horizontally</code>.
		</p>
		<ComponentPreview padding="none" hideHeader caption="Vertical stacking">
			<div class="relative w-full self-stretch">
				{@render railShell(headerFooterVertical, 'aspect-square')}
			</div>
		</ComponentPreview>
		<ComponentPreview padding="none" hideHeader caption="Horizontal stacking">
			<div class="relative w-full self-stretch">
				{@render railShell(headerFooterHorizontal, 'aspect-square')}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Callouts">
		<p class="text-site-body text-muted-foreground">
			Elevate &amp; promote news using the callout with stackable <code>Banners</code> or
			<code>Inlines</code>.
		</p>
		<ComponentPreview padding="none" hideHeader caption="Stacked inlines">
			<div class="relative w-full self-stretch">
				{@render railShell(stackedInline, 'aspect-square')}
			</div>
		</ComponentPreview>
		<ComponentPreview padding="none" hideHeader caption="Stacked banners">
			<div class="relative w-full self-stretch">
				{@render railShell(stackedBanner, 'aspect-square')}
			</div>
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

	<DocSection title="Inside a dialog">
		<p class="text-site-body text-muted-foreground">
			A settings dialog with the sidebar inside. 3 props make it fit:
			<code>collapsible="none"</code> drops the rail and the drawer,
			<code>persist={'{false}'}</code> skips the cookie, and <code>h-full</code> pins it to the
			dialog's height. Below <code>sm</code> a Select takes over.
		</p>
		<ComponentPreview code={settingsDialogCode}>
			<Button variant="secondary" onclick={() => (settingsOpen = true)}>Open settings</Button>
			<SettingsDialog open={settingsOpen} onOpenChange={(next) => (settingsOpen = next)} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="No icon rail version?">
		<p class="text-site-body text-muted-foreground">
			Hot take baked into this component: there's no icon-only collapsed mode. On purpose.
		</p>
		<p class="text-site-body text-muted-foreground">
			Icon rails look tidy in screenshots but fail in use. Six ambiguous glyphs, and you suddenly
			need to tooltip most of them until you've found the right one.
		</p>
		<p class="text-site-body text-muted-foreground">
			Nesting, section labels and complementary actions are impossible to reflect. It only benefits
			power users on simple sidebars — and it's your worst way to educate users.
		</p>
		<p class="text-site-body text-muted-foreground">
			Half a sidebar is confusing for everybody. Convert yours now.
		</p>
		<IconRailVsPeek />
	</DocSection>

	<DocSection title="Functional and perfectly aligned">
		<p class="text-site-body text-muted-foreground">
			One rhythm everywhere: 24px icon buttons with 16px icons from header to footer.
		</p>
		<ComponentPreview code={alignmentCode} padding="none" minHeightClass={SHELL_HEIGHT}>
			<AlignmentPreview />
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
