<!-- Ours: the docs shell, shared by /docs and /changelog. A plain sidebar stands in for
     upstream's, which is built from the library's Sidebar; it moves to that component once
     Sidebar is ported. Below lg, a top bar with a menu stands in for upstream's mobile
     navigation, which is built from MobileDrawer. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { ShapeProvider } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { navComponents, navSystems } from './nav.js';

	let { children }: { children: Snippet } = $props();

	// Below lg the sidebar gives way to a top bar whose menu holds the same links. It closes
	// when a link is followed.
	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));

	// The open menu covers the page, so the page goes inert under it and Escape closes it, giving
	// focus back to its toggle.
	let summary = $state<HTMLElement>();
	// At lg the top bar is hidden, so a menu left open there would leave the page inert.
	// Tailwind's lg is 64rem, so the query is too: in px the two part ways when the default font
	// size isn't 16px.
	const desktop = new MediaQuery('min-width: 64rem');
	$effect(() => {
		if (desktop.current) menuOpen = false;
	});
	function closeOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !menuOpen) return;
		event.preventDefault();
		menuOpen = false;
		summary?.focus();
	}

	const groups = [
		{
			label: undefined,
			items: [
				{ href: '/docs', name: 'Introduction' },
				{ href: '/changelog', name: 'Changelog' },
			],
		},
		{
			label: 'System',
			items: navSystems.map((s) => ({ href: `/docs/${s.slug}`, name: s.name })),
		},
		{
			label: 'Components',
			items: navComponents.map((c) => ({ href: `/docs/${c.slug}`, name: c.name })),
		},
	];

	const current = $derived(page.url.pathname.replace(/\/$/, '') || '/');
</script>

{#snippet links()}
	{#each groups.filter((g) => g.items.length) as group (group.label ?? '')}
		<div class="flex flex-col gap-0.5">
			{#if group.label}
				<p
					class="px-2 pb-1 pt-2 text-site-caption text-foreground"
					style:font-variation-settings={fontWeights.semibold}
				>
					{group.label}
				</p>
			{/if}
			{#each group.items as item (item.href)}
				<a
					href={item.href}
					aria-current={current === item.href ? 'page' : undefined}
					class="rounded-lg px-2 py-1.5 text-site-body transition-colors duration-100 hover:bg-hover {current ===
					item.href
						? 'bg-hover text-foreground'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					{item.name}
				</a>
			{/each}
		</div>
	{/each}
{/snippet}

<svelte:window onkeydown={closeOnEscape} />

<!-- Upstream's first visit is sharp (DEFAULT_SETTINGS in lib/docs/site-settings.ts). -->
<ShapeProvider defaultShape="sharp">
	<SizeProvider>
		<div class="flex min-h-dvh w-full">
			<header
				class="fixed inset-x-0 top-0 z-50 flex h-12 items-center border-b border-border/60 bg-background px-4 lg:hidden"
			>
				<a
					href="/"
					class="text-site-body text-foreground"
					style:font-variation-settings={fontWeights.semibold}
				>
					Fluid Functionalism for Svelte
				</a>
				<details bind:open={menuOpen} class="ml-auto">
					<summary
						bind:this={summary}
						class="cursor-pointer list-none rounded-lg px-2 py-1.5 text-site-body text-muted-foreground hover:bg-hover hover:text-foreground [&::-webkit-details-marker]:hidden"
					>
						Menu
					</summary>
					<nav
						aria-label="Docs"
						class="fixed inset-x-0 top-12 bottom-0 flex flex-col gap-4 overflow-y-auto bg-background px-4 py-4"
					>
						{@render links()}
					</nav>
				</details>
			</header>
			<nav
				aria-label="Docs"
				class="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 overflow-y-auto px-4 py-6 lg:flex"
			>
				<a
					href="/"
					class="px-2 text-site-title text-foreground leading-none"
					style:font-variation-settings={fontWeights.semibold}
				>
					Fluid Functionalism for Svelte
				</a>
				{@render links()}
			</nav>
			<main class="min-w-0 flex-1" inert={menuOpen && !desktop.current}>
				{@render children()}
			</main>
		</div>
	</SizeProvider>
</ShapeProvider>
