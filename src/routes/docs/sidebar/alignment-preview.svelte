<!-- Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ 6c7bfa59 (AlignmentPreview) -->
<script lang="ts" module>
	import type { IconName } from '#lib/icon-context/index.js';

	// ── Icon alignment — measured guides ─────────────────────

	// Thread rows: the same status-dot content the playground's first example
	// shows (SIDEBAR_THREADS from demo-data).
	// Svelte: upstream's app/components/demo-data.ts SIDEBAR_THREADS, kept here until the
	// playground port needs it too.
	const SIDEBAR_THREADS: readonly {
		label: string;
		badge?: string;
		status: 'active' | 'unread' | 'idle';
	}[] = [
		{ label: 'Sidebar component height in demo', status: 'active', badge: '2' },
		{ label: 'Sidebar component creation', status: 'idle', badge: '5' },
		{ label: 'Dark mode token audit', badge: '3', status: 'unread' },
		{ label: 'Scrollbar fade regression', status: 'idle', badge: '1' },
		{ label: 'Registry deploy pipeline', status: 'unread', badge: '7' },
	];

	const ALIGN_HEADER_ICONS: readonly { icon: IconName; label: string }[] = [
		{ icon: 'search', label: 'Search' },
		{ icon: 'plus', label: 'New thread' },
		{ icon: 'sliders-horizontal', label: 'Filters' },
	];

	const ALIGN_FOOTER_ICONS: readonly { icon: IconName; label: string }[] = [
		{ icon: 'settings', label: 'Settings' },
		{ icon: 'inbox', label: 'Inbox' },
	];

	type FrameBox = { left: number; top: number; height: number };
</script>

<script lang="ts">
	// Icon alignment: header buttons, row action clusters and footer buttons
	// all on the same vertical axes. The guides aren't drawn from constants —
	// every icon's centre is MEASURED and each distinct axis gets a line, so
	// the demo proves the rhythm rather than asserting it. One row keeps its
	// cluster pinned visible (until the visitor's cursor takes over) so the
	// guides visibly thread header, row and footer at once.
	// Svelte: the rail shell and the footer's user row are local, as upstream's DemoRailShell and
	// DemoFooterUser (a twin of the sidebar-user-footer block carrying the data-guide hooks). The
	// body portal is an attachment that moves the guides' layer into document.body.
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
		SidebarGroupContent,
		SidebarGroupAction,
		SidebarGroupActions,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuAction,
		SidebarMenuActions,
		SidebarMenuBadge,
	} from '#lib/components/ui/sidebar/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { SidebarInsetTopbar } from '#lib/components/sidebar-inset-topbar/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { SIDEBAR_MENU_POPUP } from '#lib/sidebar-menu-grid.js';
	import WorkspaceMenuItems from '#lib/docs/workspace-menu-items.svelte';
	import { AI_WORKSPACE } from './example-data.js';

	const icons = useIcons();
	const ChevronDown = $derived(icons['chevron-down']);
	const ChevronsUpDown = $derived(icons['chevrons-up-down']);
	const MoreIcon = $derived(icons['more-vertical']);
	const narrowQuery = new MediaQuery('(max-width: 767px)', false);
	const narrow = $derived(narrowQuery.current);

	let cursorInside = $state(false);
	let inView = $state(false);
	let guides = $state<number[]>([]);
	// The guides render in a body portal at z-[60] so they draw OVER the
	// (body-portaled, z-50) dropdown popups too — the menus sit below the
	// lines, which then vouch for the popup icons as well. Document-space
	// coordinates keep them glued to the frame while the page scrolls.
	let frameBox = $state<FrameBox | null>(null);

	function measureGuides(root: HTMLDivElement) {
		const sameBox = (a: FrameBox | null, b: FrameBox) =>
			!!a && a.left === b.left && a.top === b.top && a.height === b.height;
		// Body-resize events only shift the frame's document offset — the guide
		// xs are frame-relative and unchanged — so that path refreshes just the
		// portal anchor instead of re-running the selector sweep.
		const measureFrameBox = () => {
			const rootRect = root.getBoundingClientRect();
			const next = {
				left: rootRect.left + window.scrollX,
				top: rootRect.top + window.scrollY,
				height: rootRect.height,
			};
			if (!sameBox(frameBox, next)) frameBox = next;
		};
		const measure = () => {
			measureFrameBox();
			const rootRect = root.getBoundingClientRect();
			const xs: number[] = [];
			// Each icon contributes both edges of its 24px slot (the size-6
			// button box, centred on the glyph), so every column reads as a pair
			// of rails around the button. Row icons are scoped to the Threads
			// group — the footer's user row carries an off-rhythm trailing
			// chevron that would draw near-miss lines.
			root
				.querySelectorAll(
					'[data-guide] svg, [data-guide-img], [data-sidebar="menu-action"] svg, [data-sidebar="group-action"] svg, [data-guide-rows] [data-sidebar="menu-button"] svg, [data-guide-rows] [data-sidebar="menu-button"] .size-2',
				)
				.forEach((el) => {
					const rect = el.getBoundingClientRect();
					const center = rect.left + rect.width / 2 - rootRect.left;
					xs.push(center - 12, center + 12);
				});
			// Label-start axes get a single line at the text's leading edge — one
			// for the header's workspace name, one for the Threads group label.
			root
				.querySelectorAll(
					'[data-guide-text], [data-guide-rows] [data-sidebar="group-label"] span.truncate',
				)
				.forEach((el) => {
					xs.push(el.getBoundingClientRect().left - rootRect.left);
				});
			xs.sort((a, b) => a - b);
			// Merge edges within 2px — hidden clusters overlay the visible one.
			const merged: number[] = [];
			for (const x of xs) {
				if (!merged.length || x - merged[merged.length - 1] > 2) merged.push(x);
			}
			const prev = guides;
			if (!(prev.length === merged.length && prev.every((v, i) => v === merged[i]))) {
				guides = merged;
			}
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(root);
		// Content above the section changing height shifts the frame's document
		// offset without resizing it — watching the body catches that, but only
		// the cheap frame-box refresh rides it (any height animation elsewhere
		// on the page fires this per frame).
		const bodyObserver = new ResizeObserver(measureFrameBox);
		bodyObserver.observe(document.body);
		// Svelte: motion's useInView(frameRef, { amount: 0.5 }).
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry) inView = entry.isIntersecting;
			},
			{ threshold: 0.5 },
		);
		io.observe(root);
		return () => {
			observer.disconnect();
			bodyObserver.disconnect();
			io.disconnect();
		};
	}

	function portalToBody(node: HTMLElement) {
		document.body.appendChild(node);
		return () => node.remove();
	}
</script>

<div
	{@attach measureGuides}
	class="relative w-full self-stretch"
	role="presentation"
	onmouseenter={() => (cursorInside = true)}
	onmousemove={() => (cursorInside = true)}
	onpointerdown={() => (cursorInside = true)}
	onmouseleave={() => (cursorInside = false)}
>
	<div class="relative flex w-full overflow-hidden bg-background h-[560px] md:h-[640px]">
		<SidebarProvider
			class="h-full min-h-0"
			persist={false}
			mobileBreakpoint={0}
			width={narrow ? '100%' : undefined}
		>
			<Sidebar collapsible="none" class="h-full">
				<SidebarHeader>
					<div class="flex items-center gap-1 pr-1.5">
						<!-- The workspace dropdown, on the grid: tile nudged -ml-0.5 onto
						     the leading axis, chevron in a -mr-0.5 24px slot — and the
						     wrapper's -mr-1.5 puts that slot on the next 28px column
						     beside the three buttons. -->
						<div class="min-w-0 flex-1 -mr-1.5">
							<SidebarMenu aria-label="Workspace">
								<SidebarMenuItem>
									<DropdownMenu>
										<DropdownTrigger>
											{#snippet render(props)}
												<SidebarMenuButton {...props} aria-label="Switch workspace">
													<span
														aria-hidden="true"
														data-guide-img
														class="-ml-0.5 -mr-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground text-[10px] text-background"
														style:font-variation-settings={fontWeights.semibold}
													>
														A
													</span>
													<span
														data-guide-text
														class="min-w-0 truncate text-[13px] text-foreground"
														style:font-variation-settings={fontWeights.semibold}
													>
														{AI_WORKSPACE}
													</span>
													<span
														data-guide
														class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center"
													>
														<ChevronDown
															size={16}
															strokeWidth={1.5}
															class="text-muted-foreground"
														/>
													</span>
												</SidebarMenuButton>
											{/snippet}
										</DropdownTrigger>
										<DropdownContent
											class={SIDEBAR_MENU_POPUP}
											align="start"
											sideOffset={4}
											checkedIndex={0}
										>
											<WorkspaceMenuItems />
										</DropdownContent>
									</DropdownMenu>
								</SidebarMenuItem>
							</SidebarMenu>
						</div>
						<div data-guide class="flex items-center gap-1">
							{#each ALIGN_HEADER_ICONS as entry (entry.label)}
								{@const Icon = icons[entry.icon]}
								<Button
									variant="ghost"
									size="icon-compact"
									aria-label={entry.label}
									class="size-6 shrink-0"
								>
									<Icon />
								</Button>
							{/each}
						</div>
					</div>
				</SidebarHeader>
				<SidebarContent>
					<SidebarGroup collapsible data-guide-rows="">
						<SidebarGroupLabel>Threads</SidebarGroupLabel>
						<!-- The section header's own actions sit on the same trailing
						     axes as everything else. -->
						<SidebarGroupActions>
							<SidebarGroupAction aria-label="New thread">
								{@const Plus = icons.plus}
								<Plus />
							</SidebarGroupAction>
							<SidebarGroupAction aria-label="Filter threads">
								{@const Sliders = icons['sliders-horizontal']}
								<Sliders />
							</SidebarGroupAction>
							<SidebarGroupAction aria-label="More options">
								{@const More = icons['more-horizontal']}
								<More />
							</SidebarGroupAction>
						</SidebarGroupActions>
						<SidebarGroupContent>
							<SidebarMenu>
								<!-- Badges keep the rightmost slot; the hover cluster slides in
								     left of them. -->
								{#each SIDEBAR_THREADS as thread, i (thread.label)}
									{@const pinned = inView && !cursorInside && i === 1}
									{@const Corner = icons['corner-down-right']}
									{@const Link = icons.link}
									<SidebarMenuItem>
										<!-- "active" implies the row-active treatment — mapped to
										     "unread" (same filled dot) so no page reads as
										     selected here. -->
										<SidebarMenuButton
											status={thread.status === 'active' ? 'unread' : thread.status}
											class={pinned ? 'bg-hover' : undefined}
											style={pinned ? '--row-gutter: var(--row-gutter-hover)' : undefined}
										>
											{thread.label}
										</SidebarMenuButton>
										{#if thread.badge}<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>{/if}
										<SidebarMenuActions showOnHover class={pinned ? 'opacity-100' : undefined}>
											<SidebarMenuAction aria-label="Branch thread"><Corner /></SidebarMenuAction>
											<SidebarMenuAction aria-label="Share thread"><Link /></SidebarMenuAction>
											<SidebarMenuAction aria-label="More options"><MoreIcon /></SidebarMenuAction>
										</SidebarMenuActions>
									</SidebarMenuItem>
								{/each}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
				<SidebarFooter>
					<!-- The header's inline pattern, mirrored: the user row keeps the
					     leading run and the two icons sit past its chevron, on the
					     same trailing axes as everything above. -->
					<div class="flex items-center gap-1 pr-1.5">
						<!-- -mr-1.5 hands the row's trailing padding back to the rhythm,
						     so its chevron slot lands on the next 28px column beside the
						     icon buttons. -->
						<div class="min-w-0 flex-1 -mr-1.5">
							<SidebarMenu aria-label="User">
								<SidebarMenuItem>
									<DropdownMenu>
										<DropdownTrigger>
											{#snippet render(props)}
												<SidebarMenuButton {...props} aria-label="Open user menu">
													<!-- -ml-0.5 centres the 20px avatar on the rows' leading icon
													     axis (24px in); the chevron rides a 24px slot pulled
													     -mr-0.5 onto the trailing action axis — same idiom as the
													     nesting rows' chevron box. Svelte: an initials avatar,
													     where upstream shows a photo. -->
													<span
														data-guide-img
														class="-ml-0.5 -mr-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted-foreground text-[length:var(--fs-micro-compact,10px)] leading-[var(--lh-micro-compact,12px)] text-background"
														>A</span
													>
													<span class="min-w-0 truncate text-[13px] text-foreground"
														>Ada Lovelace</span
													>
													<span
														data-guide
														class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center"
													>
														<ChevronsUpDown
															size={16}
															strokeWidth={1.5}
															class="text-muted-foreground"
														/>
													</span>
												</SidebarMenuButton>
											{/snippet}
										</DropdownTrigger>
										<DropdownContent
											class={SIDEBAR_MENU_POPUP}
											side="top"
											align="start"
											sideOffset={6}
										>
											<MenuItem index={0} icon={icons.user} label="Profile" onSelect={() => {}} />
											<MenuItem
												index={1}
												icon={icons.settings}
												label="Settings"
												onSelect={() => {}}
											/>
											<MenuItem
												index={2}
												icon={icons['arrow-left']}
												label="Log out"
												onSelect={() => {}}
											/>
										</DropdownContent>
									</DropdownMenu>
								</SidebarMenuItem>
							</SidebarMenu>
						</div>
						<div data-guide class="flex items-center gap-1">
							{#each ALIGN_FOOTER_ICONS as entry (entry.label)}
								{@const Icon = icons[entry.icon]}
								<Button
									variant="ghost"
									size="icon-compact"
									aria-label={entry.label}
									class="size-6 shrink-0"
								>
									<Icon />
								</Button>
							{/each}
						</div>
					</div>
				</SidebarFooter>
			</Sidebar>
			{#if !narrow}
				<SidebarInset class="min-h-0"><SidebarInsetTopbar /></SidebarInset>
			{/if}
		</SidebarProvider>
	</div>
	<!-- One line per measured axis, on the accent so they read as guides,
	     not chrome — body-portaled above the dropdown popups. -->
	{#if frameBox}
		<div {@attach portalToBody} class="contents">
			{#each guides as x (x)}
				<span
					aria-hidden="true"
					class="pointer-events-none absolute z-[60] w-px opacity-40"
					style:left="{frameBox.left + x - 0.5}px"
					style:top="{frameBox.top}px"
					style:height="{frameBox.height}px"
					style:background-color="var(--focus-ring, #6B97FF)"
				></span>
			{/each}
		</div>
	{/if}
</div>
