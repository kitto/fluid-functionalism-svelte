<!-- Ours: the docs shell. A plain sidebar stands in for upstream's, which is built from the
     library's Sidebar; it moves to that component once Sidebar is ported. -->
<script lang="ts">
	import { page } from '$app/state';
	import { ShapeProvider } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { navComponents, navSystems } from '#lib/docs/nav.js';

	let { children } = $props();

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

<ShapeProvider defaultShape="rounded">
	<SizeProvider>
		<div class="flex min-h-dvh w-full">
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
				{#each groups as group (group.label ?? '')}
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
			</nav>
			<main class="min-w-0 flex-1">
				<!-- As upstream's app/docs/layout.tsx. -->
				<div class="py-20 sm:py-28 w-full max-w-[680px] mx-auto mt-12 lg:mt-0">
					{@render children()}
				</div>
			</main>
		</div>
	</SizeProvider>
</ShapeProvider>
