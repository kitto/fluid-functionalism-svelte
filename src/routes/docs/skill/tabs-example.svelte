<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/examples.tsx @ 033f95e7 (GenericTabs, TabsExample) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Tabs: weight without reflow and a sliding pill
	// ---------------------------------------------------------------------------
	// Svelte: GenericTabs is the snippet below. The skill side is the site's Tabs, which only
	// has the Base UI flavor here.
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import HeroCompare from '#lib/docs/hero-compare.svelte';
	import {
		clickStep,
		turns,
		useLoop,
		usePlayback,
		useScriptCursor,
		type Side,
	} from '#lib/docs/hero-shared.svelte.js';
	import { TABS } from './examples.js';

	const shape = useShape();
	const { rootRef, playing, bind } = usePlayback();
	const cursor = useScriptCursor(rootRef, playing);
	let generic = $state(0);
	let skill = $state(0);
	let active = $state<Side | null>(null);
	const set = (side: Side) => (i: number) => {
		if (side === 'generic') generic = i;
		else skill = i;
	};
	const tab = (side: Side) => `[data-side="${side}"] [role="tab"]`;
	useLoop(playing, () =>
		turns(
			(side) => (active = side),
			(side) => [
				...clickStep(cursor, tab(side), 1, () => set(side)(1), 700),
				...clickStep(cursor, tab(side), 2, () => set(side)(2), 700),
				...clickStep(cursor, tab(side), 0, () => set(side)(0), 900),
			],
		),
	);
</script>

<!-- Generic tabs: font-semibold on the active tab widens it and
     shoves its neighbors; the active pill jumps instead of sliding, and each
     tab paints its own hover. -->
{#snippet genericTabs()}
	<div role="tablist" class="inline-flex">
		{#each TABS as label, i (label)}
			<button
				type="button"
				role="tab"
				aria-selected={generic === i}
				onclick={() => (generic = i)}
				class={cn(
					'h-9 px-3 text-site-body text-muted-foreground [&:is(:hover,[data-script-hover])]:bg-muted/60',
					// the generic version, bold on purpose to show the reflow
					generic === i &&
						'bg-muted font-semibold text-foreground [&:is(:hover,[data-script-hover])]:bg-muted',
					shape.bg,
				)}
			>
				{label}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet skillTabs()}
	<Tabs
		selectedIndex={skill}
		onSelect={(i) => (skill = i)}
		idPrefix="skill-example-tabs"
		aria-label="Example tabs"
	>
		{#each TABS as label, i (label)}
			<TabsItem index={i} {label} />
		{/each}
	</Tabs>
{/snippet}

<HeroCompare
	{rootRef}
	{bind}
	active={playing() ? active : null}
	cursor={playing() ? cursor : null}
	generic={genericTabs}
	skill={skillTabs}
/>
