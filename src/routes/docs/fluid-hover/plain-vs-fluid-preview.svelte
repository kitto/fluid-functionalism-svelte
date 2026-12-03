<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ 6c7bfa59 (PlainVsFluidPreview) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Demo 1: plain :hover next to fluid hover
	//
	// Two scripted cursors ride the same clock down and up both lists, through
	// the gaps and past the last row, so the difference shows without the reader
	// moving. The plain list's cursor toggles a fake :hover on whichever row it
	// is inside; the fluid list's cursor feeds real mouse coordinates into the
	// hook, so the right-hand highlight is the library's own behaviour. A real
	// pointer inside the demo takes over; the script resumes when it leaves.
	// ---------------------------------------------------------------------------
	// Svelte: PlainHoverList and FluidHoverList are inline below. The cursor's motion value is
	// mirrored into state for FakeCursor, which takes a number here.
	import { untrack } from 'svelte';
	import { animate, inView, motionValue, type AnimationPlaybackControls } from 'motion';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import FakeCursor from '#lib/docs/fake-cursor.svelte';
	import FluidRow from './fluid-row.svelte';
	import {
		CURSOR_KEYFRAMES,
		CURSOR_PASS_S,
		CURSOR_TIMES,
		CURSOR_TOP,
		CURSOR_X,
		ROWS,
		rowClass,
		rowUnder,
	} from './demos.js';

	let { paused }: { paused: boolean } = $props();

	const shape = useShape();
	let fluidEl = $state<HTMLDivElement | null>(null);
	// The nearest rule: the cursor riding the gaps and padding keeps a row lit.
	const hover = useFluidHover(
		() => fluidEl,
		() => ({ nearest: true }),
	);
	let inViewNow = $state(false);
	const reduced = $derived.by(useReducedMotion());
	// A real pointer inside the demo owns both lists until it leaves.
	let userInside = $state(false);
	const scripted = $derived(inViewNow && !reduced && !userInside);
	const running = $derived(scripted && !paused);

	const y = motionValue(CURSOR_TOP);
	let cursorY = $state(CURSOR_TOP);
	let controls: AnimationPlaybackControls | null = null;
	let fakeIndex = $state<number | null>(null);

	// Svelte: useInView(rootRef, { amount: 0.35 }) is motion's vanilla `inView`.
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

	// The script is one animation, paused and resumed in place so the pause
	// button and a visiting pointer both hold the current frame.
	$effect(() => {
		if (!running) {
			controls?.pause();
			return;
		}
		if (controls) {
			controls.play();
			return;
		}
		controls = animate(y, CURSOR_KEYFRAMES, {
			duration: CURSOR_PASS_S,
			times: CURSOR_TIMES,
			ease: 'easeInOut',
			repeat: Infinity,
		});
	});
	$effect(() => () => controls?.stop());

	// Each scripted entry is a fresh session, like a real pointer coming in.
	let wasScripted = false;
	$effect(() => {
		const now = scripted;
		untrack(() => {
			if (now && !wasScripted) hover.handlers.onmouseenter();
			if (!now && wasScripted) {
				hover.handlers.onmouseleave();
				fakeIndex = null;
			}
			wasScripted = now;
		});
	});

	// Every frame of the cursor: the plain list gets what :hover would say,
	// the fluid list gets the same point as a real mouse move.
	$effect(() =>
		y.on('change', (value) => {
			cursorY = value;
			if (!scripted) return;
			fakeIndex = rowUnder(value);
			const box = fluidEl?.getBoundingClientRect();
			if (!box) return;
			hover.handlers.onmousemove({
				clientX: box.left + CURSOR_X,
				clientY: box.top + value,
			} as MouseEvent);
		}),
	);

	const frame = $derived(cn('w-full border border-border/60', shape.container));
	const labelClass =
		'flex items-center justify-center gap-2 text-site-caption text-muted-foreground';
	const plainIndex = $derived(scripted ? fakeIndex : null);
</script>

<div
	{@attach watchInView}
	class="flex w-full max-w-xl flex-col items-center gap-4"
	role="presentation"
	onmouseenter={() => (userInside = true)}
	onmousemove={() => (userInside = true)}
	onpointerdown={() => (userInside = true)}
	onmouseleave={() => (userInside = false)}
>
	<div class="grid w-full gap-5 sm:grid-cols-2">
		<div class="flex flex-col items-center gap-3">
			<div class={frame}>
				<div class="relative flex w-full flex-col gap-1 p-2">
					{#each ROWS as label, i (label)}
						<button
							type="button"
							class={cn(rowClass, 'hover:bg-hover', plainIndex === i && 'bg-hover', shape.item)}
						>
							{label}
						</button>
					{/each}
					{#if scripted}<FakeCursor x={CURSOR_X} y={cursorY} />{/if}
				</div>
			</div>
			<span class={labelClass}>
				<span aria-hidden="true">❌</span> Plain <code class="font-mono">:hover</code> blinks at every
				gap
			</span>
		</div>
		<div class="flex flex-col items-center gap-3">
			<div class={frame}>
				<div
					bind:this={fluidEl}
					class="relative flex w-full flex-col gap-1 p-2"
					role="presentation"
					{...hover.handlers}
				>
					<FluidHoverHighlight {hover} class={shape.bg} />
					{#each ROWS as label, i (label)}
						<FluidRow index={i} registerItem={hover.registerItem}>{label}</FluidRow>
					{/each}
					{#if scripted}<FakeCursor x={CURSOR_X} y={cursorY} />{/if}
				</div>
			</div>
			<span class={labelClass}>
				<span aria-hidden="true">✅</span> Fluid hover glides, one pass, one target
			</span>
		</div>
	</div>
</div>
