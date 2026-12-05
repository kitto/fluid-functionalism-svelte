<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/examples.tsx @ 6c7bfa59 (pressProps, GenericPress, SkillPress, PressExample) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Button press: 1px per side, not a scale
	// ---------------------------------------------------------------------------
	// Svelte: GenericPress and SkillPress are the snippets below.
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import HeroCompare from '#lib/docs/hero-compare.svelte';
	import {
		clickStep,
		turns,
		useLoop,
		usePlayback,
		useScriptCursor,
		type Side,
	} from '#lib/docs/hero-shared.svelte.js';
	import { SIZES, button } from './examples.js';

	const shape = useShape();
	const { rootRef, playing, bind } = usePlayback();
	const cursor = useScriptCursor(rootRef, playing);
	let generic = $state<number | null>(null);
	let skill = $state<number | null>(null);
	let active = $state<Side | null>(null);
	const set = (side: Side) => (v: number | null) => {
		if (side === 'generic') generic = v;
		else skill = v;
	};
	// Each turn clicks the small button, then the wide one.
	const target = (side: Side) => `[data-side="${side}"] button`;
	useLoop(
		playing,
		() =>
			turns(
				(side) => (active = side),
				(side) => [
					...clickStep(cursor, target(side), 0, () => set(side)(0), 260),
					{ ms: 400, run: () => set(side)(null) },
					...clickStep(cursor, target(side), 1, () => set(side)(1), 260),
					{ ms: 800, run: () => set(side)(null) },
				],
			),
		// Never leave a button held down for the visitor taking over.
		() => {
			generic = null;
			skill = null;
		},
	);

	/** Script and pointer both drive which button is down, since :active can't
	 *  be scripted. `pressed` is the index of the button held, or null. */
	function pressProps(side: Side, index: number, pressed: number | null) {
		return {
			'data-pressed': pressed === index,
			onpointerdown: () => set(side)(index),
			onpointerup: () => set(side)(null),
			onpointerleave: () => set(side)(null),
		};
	}
</script>

<!-- Generic: scale(0.9) takes 10% of each button, not a fixed amount. The
     48px button loses about 2px a side; the 256px one loses about 13px a side
     but under 2px top and bottom, so it squashes. It takes the same pressed
     color as the skill side, so the geometry is the only difference. -->
{#snippet genericPress()}
	<div class="flex w-full flex-col items-center gap-4">
		{#each SIZES as { className, label }, i (label)}
			<button
				type="button"
				{...pressProps('generic', i, generic)}
				class={cn(
					button,
					className,
					// Tailwind v4's scale-* sets the `scale` property, not transform.
					'bg-foreground transition-[scale,background-color] duration-150 ease-out',
					'[&:is(:hover,[data-script-hover]):not([data-pressed=true])]:bg-foreground/90',
					generic === i &&
						'scale-90 bg-[color-mix(in_oklab,var(--foreground)_80%,var(--background))]',
					shape.bg,
				)}
			>
				{label}
			</button>
		{/each}
	</div>
{/snippet}

<!-- With the skill: the Button's press. The surface sits 1px inside and a
     same-color 1px spread fills it out; pressing collapses the spread, so the
     surface shrinks exactly 1px per side at any size. Fast in (80ms), slow
     out (180ms). -->
{#snippet skillPress()}
	<div class="flex w-full flex-col items-center gap-4">
		{#each SIZES as { className, label }, i (label)}
			<button
				type="button"
				{...pressProps('skill', i, skill)}
				class={cn(
					button,
					className,
					// The Button's hover: the surface eases 10% toward the page.
					'[--btn-rest:var(--foreground)] [&:is(:hover,[data-script-hover])]:[--btn-rest:color-mix(in_oklab,var(--foreground)_90%,var(--background))]',
					shape.bg,
				)}
			>
				<span
					aria-hidden="true"
					class={cn(
						'absolute inset-px rounded-[inherit] bg-[var(--btn-bg)] transition-[box-shadow,background-color]',
						skill === i
							? 'shadow-[0_0_0_0px_var(--btn-bg)] [--btn-bg:color-mix(in_oklab,var(--foreground)_80%,var(--background))] [transition-duration:80ms,80ms]'
							: 'shadow-[0_0_0_1px_var(--btn-bg)] [--btn-bg:var(--btn-rest)] [transition-duration:180ms,80ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1),ease]',
					)}
				></span>
				<span class="relative">{label}</span>
			</button>
		{/each}
	</div>
{/snippet}

<HeroCompare
	{rootRef}
	{bind}
	active={playing() ? active : null}
	cursor={playing() ? cursor : null}
	generic={genericPress}
	skill={skillPress}
/>
