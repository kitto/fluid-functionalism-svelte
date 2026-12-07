<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/menu-example.tsx @ 033f95e7 (GenericList, SkillList, MenuExample) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Menu example for /docs/skill: the same menu twice. Left is what
	// an agent writes on its own: a per-row :hover that snaps on and off, a
	// selected background that jumps, and a bold label that pushes its count. Right is
	// what it writes with the skill: fluid hover, a selection that springs to the
	// picked row, and a weight change that moves nothing. The scripted cursor
	// the other examples share plays the generic list, then the skill list, turn
	// by turn. It hovers like a real pointer, so the left list's :hover and the
	// right list's fluid hover both answer it; a real pointer takes over while
	// it is inside.
	// ---------------------------------------------------------------------------
	// Svelte: GenericList and SkillList are the snippets below; FluidRow is its own component.
	import { Check } from '@lucide/svelte';
	import { spring } from '#lib/springs.js';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import HeroCompare from '#lib/docs/hero-compare.svelte';
	import {
		clickStep,
		glideStep,
		turns,
		useLoop,
		usePlayback,
		useScriptCursor,
		type Side,
	} from '#lib/docs/hero-shared.svelte.js';
	import FluidRow from './menu-fluid-row.svelte';
	import { HOLD_MS, ROWS, TURN, rowBase, rowTop } from './menu.js';

	const shape = useShape();
	let skillEl = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(() => skillEl);
	const { rootRef, playing, bind } = usePlayback();
	const cursor = useScriptCursor(rootRef, playing);
	let generic = $state(0);
	let skill = $state(0);
	let active = $state<Side | null>(null);
	const select = (side: Side) => (i: number) => {
		if (side === 'generic') generic = i;
		else skill = i;
	};
	const row = (side: Side) => `[data-side="${side}"] button`;
	useLoop(playing, () =>
		turns(
			(side) => (active = side),
			(side) =>
				TURN.flatMap(({ row: i, click }) =>
					click
						? clickStep(cursor, row(side), i, () => select(side)(i), HOLD_MS)
						: [glideStep(cursor, row(side), i, HOLD_MS)],
				),
		),
	);
	const selectedMotion = (): MotionProps => ({
		initial: false,
		animate: { y: rowTop(skill) },
		transition: spring.moderate,
	});
</script>

<!-- Generic: :hover per row with no transition, font-weight bold that
     widens the label, and a selected background that jumps. -->
{#snippet genericList()}
	<div class="relative flex w-full flex-col p-2">
		{#each ROWS as { label, count }, i (label)}
			<button
				type="button"
				onclick={() => (generic = i)}
				class={cn(
					rowBase,
					// Hover louder than the selection: the cursor, not the pick,
					// is what the eye lands on. Scripted hover counts as hover.
					'[&:is(:hover,[data-script-hover])]:bg-selected dark:[&:is(:hover,[data-script-hover])]:bg-selected',
					// the generic version, bold on purpose to show the reflow
					generic === i && 'bg-selected/50 font-bold dark:bg-accent/40',
					shape.item,
				)}
			>
				{label}
				<span class="text-site-caption tabular-nums text-muted-foreground">{count}</span>
				<!-- Static check: pops in and out with the selection. -->
				{#if generic === i}
					<Check class="ml-auto size-4 shrink-0" strokeWidth={2} />
				{/if}
			</button>
		{/each}
	</div>
{/snippet}

<!-- With the skill: one fluid highlight, a selected background that springs
     on the moderate tier, and weight without reflow. -->
{#snippet skillList()}
	<div
		bind:this={skillEl}
		class="relative flex w-full flex-col p-2"
		role="presentation"
		{...hover.handlers}
	>
		<div
			aria-hidden="true"
			class={cn(
				'pointer-events-none absolute inset-x-2 top-0 h-9 bg-selected/50 dark:bg-accent/40',
				shape.bg,
			)}
			style={motionStyle(selectedMotion)}
			{@attach motion(selectedMotion)}
		></div>
		<FluidHoverHighlight {hover} class={shape.bg} />
		{#each ROWS as { label, count }, i (label)}
			<FluidRow
				index={i}
				registerItem={hover.registerItem}
				selected={skill === i}
				onSelect={(n) => (skill = n)}
				{label}
				{count}
			/>
		{/each}
	</div>
{/snippet}

<HeroCompare
	{rootRef}
	{bind}
	bare
	active={playing() ? active : null}
	cursor={playing() ? cursor : null}
	generic={genericList}
	skill={skillList}
/>
