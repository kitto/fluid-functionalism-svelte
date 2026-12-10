<!-- Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ d26eb157 (IconRailVsPeekDemo, IconRailVsPeekPreview) -->
<script lang="ts" module>
	import type { IconName } from '#lib/icon-context/index.js';

	/** One clock drives both panels so the contrast is the point: while the left
	 *  cursor is still quizzing tooltips one icon at a time, the right cursor's
	 *  single hover already brought the whole sidebar back. */
	const RAIL_PHASES = ['rest', 'hover-0', 'hover-1', 'hover-2', 'hover-3', 'away'] as const;
	type RailPhase = (typeof RAIL_PHASES)[number];
	const RAIL_PHASE_MS: Record<RailPhase, number> = {
		rest: 900,
		'hover-0': 1600,
		'hover-1': 1600,
		'hover-2': 1600,
		'hover-3': 1600,
		away: 1500,
	};

	/** Two labeled sections of three — the peek shows them as-is; the rail has
	 *  nowhere to put the labels, so between its groups all that survives is a
	 *  divider. */
	const RAIL_GROUPS: readonly {
		label: string;
		items: readonly { icon: IconName; label: string }[];
	}[] = [
		{
			label: 'Workspace',
			items: [
				{ icon: 'message-circle', label: 'Chat' },
				{ icon: 'brain', label: 'Agents' },
				{ icon: 'square-library', label: 'Knowledge' },
			],
		},
		{
			label: 'Operations',
			items: [
				{ icon: 'play', label: 'Runs' },
				{ icon: 'star', label: 'Evals' },
				{ icon: 'settings', label: 'Settings' },
			],
		},
	];

	/** The cursor quizzes these rail indices — from the first item down and
	 *  across the divider, where the section context is exactly what the rail
	 *  can't show. */
	const RAIL_HOVER_TARGETS = [0, 1, 2, 3] as const;

	/* Geometry the cursors aim at: the rail opens with the size-6 workspace tile
	   (mb-1), so its size-8 icons start at y=40 in a gap-1 column (centers 36px
	   apart, first at y=56); the divider between groups (my-1 h-px, plus the
	   column gap on both sides) pushes the second group down 13px. The peek
	   trigger is size-7 inset pl-3.5 pt-3.5 into the corner (center at 28,28). */
	const railIconCenterY = (index: number) => (index < 3 ? 56 + 36 * index : 177 + 36 * (index - 3));

	const TILE_RADIUS = { pill: 'rounded-full', rounded: 'rounded-md', sharp: 'rounded-[1px]' };
</script>

<script lang="ts">
	// Svelte: the demo frame and the preview are one component; FakeCursor and CompareLabel are
	// the snippets below. AnimatePresence is `{#if}` with `out:presence`, and for the keyed
	// tooltip a one-item keyed each, so the old tooltip fades while the next one comes in.
	import { untrack } from 'svelte';
	import { inView } from 'motion';
	import { useIcons, useIcon } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSurface } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { spring } from '#lib/springs.js';
	import {
		motion,
		motionStyle,
		presence,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import { AI_WORKSPACE } from './example-data.js';
	import { noIconRailCode } from './code.js';

	const icons = useIcons();
	const shape = useShape();
	// Same surface math as the real peek card: one step above the substrate,
	// wearing the overlay shadow.
	const substrate = useSurface();
	const floatingLevel = $derived(Math.min(substrate() + 1, 8));
	const reduced = $derived.by(useReducedMotion());
	const PauseIcon = useIcon('pause');
	const PlayIcon = useIcon('play');

	let paused = $state(false);
	let inViewNow = $state(false);
	let phase = $state<RailPhase>('rest');

	// Svelte: useInView(containerRef, { amount: 0.35 }) is motion's vanilla `inView`.
	function watchInView(node: HTMLElement) {
		return inView(
			node,
			() => {
				inViewNow = true;
				return () => (inViewNow = false);
			},
			{ amount: 0.35 },
		);
	}

	// Pausing clears the timer and freezes the current phase in place; resuming
	// picks the loop back up from that phase.
	$effect(() => {
		if (!inViewNow || reduced || paused) return;
		let index = RAIL_PHASES.indexOf(untrack(() => phase));
		let timer: ReturnType<typeof setTimeout>;
		const step = () => {
			const current = RAIL_PHASES[index];
			phase = current;
			timer = setTimeout(() => {
				index = (index + 1) % RAIL_PHASES.length;
				step();
			}, RAIL_PHASE_MS[current]);
		};
		step();
		return () => clearTimeout(timer);
	});

	// Reduced motion holds the frame that tells the story — a tooltip mid-quiz
	// on the left, the peek open on the right — with no cursors and no loop.
	const effective = $derived<RailPhase>(reduced ? 'hover-1' : phase);
	const hoverStep = $derived(
		effective.startsWith('hover-') ? Number(effective.slice('hover-'.length)) : null,
	);
	const hoverIndex = $derived(hoverStep === null ? null : RAIL_HOVER_TARGETS[hoverStep]);
	const engaged = $derived(hoverIndex !== null);
	const railItems = RAIL_GROUPS.flatMap((group) => group.items);
	const PanelLeftIcon = $derived(icons['panel-left']);
	const MoreVertical = $derived(icons['more-vertical']);
</script>

{#snippet playbackIcon()}
	{#if paused}
		{@const Icon = PlayIcon()}
		<Icon size={16} strokeWidth={1.5} />
	{:else}
		{@const Icon = PauseIcon()}
		<Icon size={16} strokeWidth={1.5} />
	{/if}
{/snippet}

{#snippet fakeCursor(x: number, y: number)}
	{@const cursorMotion = (): MotionProps => ({
		initial: false,
		animate: { x, y },
		transition: spring.slow,
	})}
	<span
		aria-hidden="true"
		class="pointer-events-none absolute left-0 top-0 z-30"
		style={motionStyle(cursorMotion)}
		{@attach motion(cursorMotion)}
	>
		<svg width="18" height="18" viewBox="0 0 24 24">
			<path
				d="m4 4 7.07 17 2.51-7.39L21 11.07z"
				stroke-width="1.5"
				stroke-linejoin="round"
				class="fill-foreground stroke-background"
			/>
		</svg>
	</span>
{/snippet}

{#snippet compareLabel(mark: string, text: string)}
	<span class="text-site-caption text-muted-foreground text-center">
		<span aria-hidden="true">{mark}</span>
		{text}
	</span>
{/snippet}

<!-- The comparison's frame: adds the play/pause playback button (the same
     header slot the thinking-steps demos use) so the loop can be held on any
     frame. -->
<ComponentPreview
	code={noIconRailCode}
	padding="responsive"
	playbackButton={{
		icon: playbackIcon,
		tooltip: paused ? 'Play' : 'Pause',
		onClick: () => (paused = !paused),
	}}
>
	<div
		{@attach watchInView}
		class="flex w-full flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-center"
	>
		<div class="flex w-full min-w-0 max-w-[340px] flex-col gap-2">
			<div
				class="relative z-20 h-80 overflow-hidden border border-border bg-background {shape.container}"
			>
				<div
					class="absolute inset-y-0 left-0 flex w-11 flex-col items-center gap-1 border-r border-border/60 pt-2"
				>
					<span
						aria-hidden="true"
						class="mb-1 flex size-6 shrink-0 items-center justify-center bg-foreground text-[11px] leading-3.5 text-background {TILE_RADIUS[
							shape.variant
						]}"
						style:font-variation-settings={fontWeights.semibold}
					>
						A
					</span>
					{#each RAIL_GROUPS as group, g (group.label)}
						<!-- The section label has no icon to shrink to — all that's
						     left of it is this line. -->
						{#if g > 0}<span aria-hidden="true" class="my-1 h-px w-6 bg-border"></span>{/if}
						{#each group.items as item, i (item.label)}
							{@const index = g * 3 + i}
							{@const Icon = icons[item.icon]}
							<span
								class="flex size-8 items-center justify-center rounded-lg transition-colors duration-80 {hoverIndex ===
								index
									? 'bg-hover text-foreground'
									: 'text-muted-foreground'}"
							>
								<Icon size={16} strokeWidth={1.5} />
							</span>
						{/each}
					{/each}
				</div>
				<!-- The tooltip arrives late on purpose — the hover-and-wait IS the cost. -->
				{#each hoverIndex === null ? [] : [hoverIndex] as index (index)}
					<span
						class="absolute z-20 rounded-md bg-foreground px-2 py-1 text-[11px] leading-none text-background"
						style:left="52px"
						style:top="{railIconCenterY(index) - 10}px"
						{@attach motion(() => ({
							initial: { opacity: 0, x: -4 },
							animate: {
								opacity: 1,
								x: 0,
								transition: { ...spring.fast, delay: reduced ? 0 : 0.5 },
							},
						}))}
						out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
					>
						{railItems[index].label}
					</span>
				{/each}
				{#if !reduced}
					{@render fakeCursor(
						hoverIndex !== null ? 20 : 210,
						hoverIndex !== null ? railIconCenterY(hoverIndex) + 2 : 260,
					)}
				{/if}
			</div>
			{@render compareLabel('❌', 'Icon rail: six glyphs, one tooltip at a time')}
		</div>

		<div class="flex w-full min-w-0 max-w-[340px] flex-col gap-2">
			<div
				class="relative z-20 h-80 overflow-hidden border border-border bg-background {shape.container}"
			>
				<!-- All the chrome a collapsed sidebar leaves behind: the trigger,
				     inset 14px into the corner. Hover shows only while the cursor is
				     actually on it — once the peek covers it, no state lingers
				     behind. -->
				<div class="flex items-start pl-3.5 pt-3.5">
					<span
						class="flex size-7 items-center justify-center rounded-md transition-colors duration-80 {effective ===
						'hover-0'
							? 'bg-hover text-foreground'
							: 'text-muted-foreground'}"
					>
						<PanelLeftIcon size={16} strokeWidth={1.5} />
					</span>
				</div>
				<!-- The peek card wears the real overlay treatment: one surface
				     above the substrate, overlay shadow, no border — same recipe as
				     the component's own peek, in its floating-variant gutter. -->
				{#if engaged}
					<div
						class="absolute inset-y-2 left-2 z-10 flex w-44 flex-col gap-0.5 overflow-hidden p-2 {shape.container} {surfaceClasses(
							floatingLevel,
							3,
						)}"
						{@attach motion(() => ({
							initial: { x: '-108%' },
							animate: { x: 0, transition: spring.moderate },
						}))}
						out:presence={{ exit: { x: '-108%', transition: spring.moderate.exit } }}
					>
						<div class="flex items-center gap-2 px-1 pb-1 pt-0.5">
							<span
								class="flex size-5 items-center justify-center bg-foreground text-[10px] text-background {TILE_RADIUS[
									shape.variant
								]}"
								style:font-variation-settings={fontWeights.semibold}
							>
								A
							</span>
							<span
								class="text-[12px] text-foreground"
								style:font-variation-settings={fontWeights.semibold}
							>
								{AI_WORKSPACE}
							</span>
						</div>
						<!-- The same six items, with the structure the rail dropped:
						     both section labels, shown normally. -->
						{#each RAIL_GROUPS as group, g (group.label)}
							<!-- Regular SidebarGroupLabel metrics: h-8, px-2, 12px. -->
							<span class="flex h-8 shrink-0 items-center px-2 text-[12px] text-muted-foreground">
								{group.label}
							</span>
							{#each group.items as item, i (item.label)}
								{@const isActive = g === 0 && i === 0}
								{@const Icon = icons[item.icon]}
								<div
									class="flex h-7 shrink-0 items-center gap-2 rounded-lg px-2 {isActive
										? 'bg-active'
										: ''}"
								>
									<span class="text-muted-foreground">
										<Icon size={14} strokeWidth={1.5} />
									</span>
									<span class="text-[12px] text-foreground">{item.label}</span>
									<!-- The active row keeps its menu action visible —
									     one more thing the rail has no room for. -->
									{#if isActive}
										<span class="ml-auto text-muted-foreground">
											<MoreVertical size={14} strokeWidth={1.5} />
										</span>
									{/if}
								</div>
							{/each}
						{/each}
					</div>
				{/if}
				<!-- One hover on the trigger opens the peek; then the cursor is
				     already picking a destination while the other panel is still
				     waiting on tooltips. -->
				{#if !reduced}
					{@render fakeCursor(
						effective === 'hover-0' ? 26 : engaged ? 72 : 210,
						effective === 'hover-0' ? 26 : engaged ? 90 : 260,
					)}
				{/if}
			</div>
			{@render compareLabel('✅', 'Peek on hover: the whole sidebar, one hover')}
		</div>
	</div>
</ComponentPreview>
