<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar-layout.tsx @ 033f95e7 (SidebarLayout) -->
<script lang="ts">
	// Svelte: the release marks land in a later step of the site port.
	// pageOrder holds the pages this site has (nav.ts).
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { navComponents, navSystems } from '#lib/docs/nav.js';
	import {
		SidebarProvider,
		SidebarTrigger,
		SidebarInset,
	} from '#lib/components/ui/sidebar/index.js';
	import SiteSidebar from './site-sidebar.svelte';
	import CloseSheetOnNavigate from './close-sheet-on-navigate.svelte';
	import DesktopReopenTrigger from './desktop-reopen-trigger.svelte';
	import SidebarShortcutToast from './sidebar-shortcut-toast.svelte';
	import RightPanel from './right-panel.svelte';
	import SiteCommandMenuProvider from './site-command-menu-provider.svelte';
	import SiteCommandMenu from './site-command-menu.svelte';
	import { provideRightRail } from '#lib/right-rail.svelte.js';

	let { children, defaultOpen = true }: { children: Snippet; defaultOpen?: boolean } = $props();

	// Svelte: upstream's root layout reads the sidebar_state cookie on the server. This site is
	// prerendered, so the server draws the rail open, app.html's head script marks <html>
	// collapsed before the first paint (app.css holds the rail at zero width under the mark),
	// and the client starts from the cookie, which hydration applies before the mark goes.
	const savedOpen =
		typeof document === 'undefined' ||
		!/(?:^|;\s*)sidebar_state=false(?:;|$)/.test(document.cookie);
	$effect(() => {
		delete document.documentElement.dataset.sidebar;
	});

	// Svelte: RightRailProvider.
	provideRightRail();

	const pageOrder = [
		'/',
		'/docs',
		'/changelog',
		...navSystems.map((s) => `/docs/${s.slug}`),
		...navComponents.map((c) => `/docs/${c.slug}`),
	];

	const pathname = $derived(page.url.pathname.replace(/(.)\/$/, '$1'));
	// Svelte: /demo is the one full-screen page ported so far; our test pages (/probe) stand
	// where upstream's others (/compare, /stars, /og, /concepts) do.
	const isFullscreen = $derived(pathname === '/demo' || pathname.startsWith('/probe'));

	// Arrow key navigation between pages — a plain index so held keys keep advancing (a
	// handler reading the current path would lose key-repeat events between navigations).
	let expectedIndex = pageOrder.indexOf(page.url.pathname.replace(/(.)\/$/, '$1'));
	$effect(() => {
		expectedIndex = pageOrder.indexOf(pathname);
	});

	function handleKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
		// A component already used this key (a DataTable resize handle).
		if (e.defaultPrevented) return;

		const tag = (e.target as HTMLElement).tagName;
		const role = (e.target as HTMLElement).getAttribute?.('role');
		if (
			tag === 'INPUT' ||
			tag === 'TEXTAREA' ||
			tag === 'SELECT' ||
			(e.target as HTMLElement).isContentEditable ||
			role === 'slider' ||
			role === 'separator' ||
			role === 'tablist' ||
			role === 'radiogroup' ||
			role === 'listbox' ||
			role === 'menu'
		)
			return;

		// Also skip if focus is inside a component that uses arrow keys
		const closest = (e.target as HTMLElement).closest?.(
			'[role=slider],[role=tablist],[role=radiogroup],[role=listbox],[role=menu],[role=menubar]',
		);
		if (closest) return;

		const currentIndex = expectedIndex;
		if (currentIndex === -1) return;

		const nextIndex = e.key === 'ArrowLeft' ? currentIndex - 1 : currentIndex + 1;
		if (nextIndex < 0 || nextIndex >= pageOrder.length) return;

		e.preventDefault();
		expectedIndex = nextIndex;
		void goto(pageOrder[nextIndex]);
	}
</script>

<svelte:window onkeydown={handleKeyDown} />

<SiteCommandMenuProvider>
	<!-- ⌘K anywhere: every page and setting in one field. -->
	<SiteCommandMenu />
	{#if isFullscreen}
		<main class="min-h-screen">
			{@render children()}
		</main>
	{:else}
		<!-- The Sidebar component, dogfooded: the provider owns the desktop
		     collapse (⌘B + cookie persistence) and the mobile sheet. The site
		     switches rail ↔ sheet at xl, so the breakpoint is 1280 instead of the
		     component's 768 default. -->
		<SidebarProvider
			defaultOpen={defaultOpen && savedOpen}
			mobileBreakpoint={1280}
			class="min-h-screen"
			data-site-sidebar
		>
			<SiteSidebar />
			<CloseSheetOnNavigate />

			<!-- Mobile trigger for the sheet; desktop collapse uses [ or the rail.
			     It floats over the page, so a blurred page-colored ground keeps
			     the icon legible over headings scrolling under it. -->
			<SidebarTrigger
				class="xl:hidden fixed top-4 left-4 z-[calc(var(--z-sticky,30)+1)] bg-background/70 backdrop-blur-md"
				aria-label="Open navigation"
			/>
			<DesktopReopenTrigger />
			<SidebarShortcutToast />

			<!-- Main content -->
			<SidebarInset class="min-w-0">
				{@render children()}
			</SidebarInset>

			<!-- Desktop right panel. -->
			<div data-site-right-panel class="contents">
				<RightPanel />
			</div>
		</SidebarProvider>
	{/if}
</SiteCommandMenuProvider>
