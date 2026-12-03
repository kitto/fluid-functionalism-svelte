<!-- Ported from mickadesign/fluid-functionalism app/docs/reveal/demos.tsx @ 6c7bfa59 (AppScreen) -->
<script lang="ts" module>
	export interface AppReady {
		sidebar: boolean;
		stats: boolean[];
		threads: boolean;
	}
</script>

<script lang="ts">
	// Svelte: NavIcon, Line, SidebarItems, SidebarSkeleton, Stats, Threads and ThreadsSkeleton
	// are snippets of this component, the one place that draws them.
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons, type IconName } from '#lib/icon-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import Swap from './swap.svelte';
	import { NAV, STATS, TEAMS, THREADS } from './data.js';

	/** The app: a sidebar beside the preset, and a main column that takes it.
	 *  With `ready`, each data block shows its skeleton until it is ready;
	 *  without, the screen renders loaded. */
	let { mainClassName, ready }: { mainClassName?: string; ready?: AppReady } = $props();

	const icons = useIcons();
	const shape = useShape();
	const card = $derived(cn('flex flex-col gap-1 bg-muted p-4', shape.container));
	const semibold = fontWeights.semibold;
	const bold = fontWeights.bold;
</script>

{#snippet navIcon(name: IconName)}
	{@const Glyph = icons[name]}
	<Glyph size={16} strokeWidth={1.5} class="shrink-0" />
{/snippet}

<!-- 1 line of text as a skeleton: a box the line's height, so a block of
     these is exactly as tall as the text it stands in for. -->
{#snippet line(className?: string, height = 'h-4')}
	<span class={cn('flex items-center', height)}>
		<Skeleton class={cn('h-2.5 bg-hover', className)} />
	</span>
{/snippet}

{#snippet sidebarItems()}
	<nav class="reveal-items flex flex-col gap-0.5">
		{#each NAV as item, i (item.label)}
			<span
				class={cn(
					'flex items-center gap-2 rounded-md px-2 py-1.5 text-site-caption',
					i === 0 ? 'bg-muted text-foreground' : 'text-muted-foreground',
				)}
			>
				{@render navIcon(item.icon)}
				<span class="flex-1 truncate">{item.label}</span>
				{#if item.count}<span class="tabular-nums">{item.count}</span>{/if}
			</span>
		{/each}
		<span class="px-2 pt-4 pb-1.5 text-site-caption text-muted-foreground"> Teams </span>
		{#each TEAMS as team (team)}
			<span
				class="flex items-center gap-2 rounded-md px-2 py-1.5 text-site-caption text-muted-foreground"
			>
				<span class="flex size-4 items-center justify-center">
					<span class="size-1.5 rounded-full bg-muted-foreground"></span>
				</span>
				{team}
			</span>
		{/each}
	</nav>
{/snippet}

{#snippet skeletonRow(width: string)}
	<span class="flex items-center gap-2 px-2 py-1.5">
		<Skeleton class="size-4 rounded-sm bg-hover" />
		{@render line(width)}
	</span>
{/snippet}

{#snippet sidebarSkeleton()}
	<div aria-hidden="true" class="reveal-items flex flex-col gap-0.5">
		{#each NAV as item, i (item.label)}
			{@render skeletonRow(['w-12', 'w-24', 'w-16', 'w-10'][i])}
		{/each}
		<span class="px-2 pt-4 pb-1.5">
			{@render line('w-10')}
		</span>
		{#each TEAMS as team, i (team)}
			{@render skeletonRow(['w-14', 'w-12', 'w-10'][i])}
		{/each}
	</div>
{/snippet}

<!-- Each metric is its own request, so each card swaps from its skeleton on
     its own: a new element lands in the grid and plays its step. -->
{#snippet stats(statsReady?: boolean[])}
	<div class="reveal-items grid grid-cols-3 gap-3">
		{#each STATS as s, i (s.label)}
			<Swap ready={statsReady?.[i]}>
				{#snippet skeleton()}
					<div class={card}>
						{@render line('w-14')}
						{@render line('h-5 w-10', 'h-7')}
					</div>
				{/snippet}
				<div class={card}>
					<span class="truncate text-site-caption text-muted-foreground">
						{s.label}
					</span>
					<span
						class="text-[24px] leading-[28px] text-foreground tabular-nums"
						style:font-variation-settings={semibold}
					>
						{s.value}
					</span>
				</div>
			</Swap>
		{/each}
	</div>
{/snippet}

{#snippet threads()}
	<div class="reveal-items flex flex-col divide-y divide-border">
		{#each THREADS as t (t.subject)}
			<div class="flex items-center gap-3 py-2.5">
				<span
					class={cn(
						'size-1.5 shrink-0 rounded-full',
						t.unread ? 'bg-foreground' : 'bg-transparent',
					)}
				></span>
				<span
					class="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-site-micro text-muted-foreground"
				>
					{t.initials}
				</span>
				<span
					class="w-24 shrink-0 truncate text-site-caption text-foreground"
					style:font-variation-settings={t.unread ? semibold : undefined}
				>
					{t.from}
				</span>
				<span
					class={cn(
						'min-w-0 flex-1 truncate text-site-caption',
						t.unread ? 'text-foreground' : 'text-muted-foreground',
					)}
				>
					{t.subject}
				</span>
				<span
					class="hidden shrink-0 rounded-full border border-border px-2 text-[11px] leading-[18px] text-muted-foreground @xl:inline"
				>
					{t.tag}
				</span>
				<span class="w-9 shrink-0 text-right text-site-caption text-muted-foreground tabular-nums">
					{t.time}
				</span>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet threadsSkeleton()}
	<div aria-hidden="true" class="reveal-items flex flex-col divide-y divide-border">
		{#each THREADS as t, i (t.subject)}
			<div class="flex items-center gap-3 py-2.5">
				<span class="size-1.5 shrink-0"></span>
				<Skeleton class="size-7 shrink-0 rounded-full bg-hover" />
				{@render line('w-20')}
				<span class="min-w-0 flex-1">
					{@render line('w-full')}
				</span>
				<Skeleton
					class="hidden h-[20px] w-14 shrink-0 rounded-full bg-hover @xl:block"
					style="opacity: {1 - i * 0.05}"
				/>
				{@render line('ml-auto w-8')}
			</div>
		{/each}
	</div>
{/snippet}

<div class="flex h-full min-h-[500px] text-left">
	<aside class="hidden w-48 shrink-0 flex-col gap-4 border-r border-border p-3 sm:flex">
		<span class="flex items-center gap-2 px-2 py-1">
			<span
				class="flex size-6 items-center justify-center rounded-md bg-foreground text-[12px] leading-4 text-background"
				style:font-variation-settings={bold}
			>
				T
			</span>
			<span class="text-site-body text-foreground" style:font-variation-settings={semibold}>
				Tidepool
			</span>
		</span>
		<Swap ready={ready?.sidebar} skeleton={sidebarSkeleton}>
			{@render sidebarItems()}
		</Swap>
		<span class="mt-auto flex items-center gap-2 px-2 py-1 text-site-caption text-muted-foreground">
			<span
				class="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] leading-3"
			>
				AL
			</span>
			Ana Lima
		</span>
	</aside>
	<main class={cn('@container flex min-w-0 flex-1 flex-col gap-6 p-6', mainClassName)}>
		<div class="flex items-center justify-between gap-4">
			<div class="flex min-w-0 flex-col">
				<span
					class="text-[20px] leading-[26px] text-foreground"
					style:font-variation-settings={bold}
				>
					Inbox
				</span>
				<span class="truncate text-site-caption text-muted-foreground">
					38 open, 5 waiting on you
				</span>
			</div>
			<div class="flex items-center gap-2">
				<span
					class="hidden h-7 w-40 items-center gap-2 rounded-full border border-border px-3 text-site-caption text-muted-foreground @lg:flex"
				>
					{@render navIcon('search')}
					Search
				</span>
				<Button size="compact" tabindex={-1}>New thread</Button>
			</div>
		</div>
		{@render stats(ready?.stats)}
		<Swap ready={ready?.threads} skeleton={threadsSkeleton}>
			{@render threads()}
		</Swap>
	</main>
</div>
