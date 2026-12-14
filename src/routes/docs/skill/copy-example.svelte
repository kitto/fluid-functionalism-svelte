<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/examples.tsx @ d26eb157 (CopyField, GenericCopy, CopyExample) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Copy field: the action swaps in place, the field never reflows
	// ---------------------------------------------------------------------------
	// Svelte: CopyField and GenericCopy are the snippet below.
	import { Check, Copy } from '@lucide/svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { InputCopy } from '#lib/components/ui/input-copy/index.js';
	import HeroCompare from '#lib/docs/hero-compare.svelte';
	import {
		clickStep,
		turns,
		useLoop,
		usePlayback,
		useScriptCursor,
		type Side,
	} from '#lib/docs/hero-shared.svelte.js';
	import { COMMAND, actionClass, clickWithoutClipboard } from './examples.js';

	const shape = useShape();
	const { rootRef, playing, bind } = usePlayback();
	const cursor = useScriptCursor(rootRef, playing);
	let generic = $state(false);
	let active = $state<Side | null>(null);
	useLoop(
		playing,
		() =>
			turns(
				(side) => (active = side),
				(side) =>
					side === 'generic'
						? [
								// Aim for the small action button, the only part that copies.
								...clickStep(
									cursor,
									'[data-side="generic"] button',
									0,
									() => (generic = true),
									1400,
								),
								{ ms: 600, run: () => (generic = false) },
							]
						: // Click the command itself: the whole field copies.
							clickStep(
								cursor,
								'[data-side="skill"] mark',
								0,
								() => {
									clickWithoutClipboard(
										rootRef.current?.querySelector<HTMLElement>('[data-side="skill"] button') ??
											null,
										COMMAND,
									);
								},
								2300,
							),
			),
		// InputCopy reverts on its own timer; the generic "Copied!" waits on the script.
		() => (generic = false),
	);
	const Icon = $derived(generic ? Check : Copy);
</script>

<!-- The generic read-only field: the command, truncated, with the
     copy action inside on the right, like shadcn's copy input.
     Generic: the icon snaps to a check and "Copy" turns into "Copied!", which
     is wider, so the action grows and eats into the command text. -->
{#snippet genericCopy()}
	<div
		class={cn(
			'flex h-9 w-full max-w-[240px] items-center gap-1 border border-border bg-background pl-3 pr-1',
			shape.bg,
		)}
	>
		<span class="min-w-0 flex-1 truncate font-mono text-site-caption text-muted-foreground"
			>{COMMAND}</span
		>
		<button type="button" onclick={() => (generic = !generic)} class={cn(actionClass, shape.bg)}>
			<Icon class="size-3.5" strokeWidth={1.5} />
			{generic ? 'Copied!' : 'Copy'}
		</button>
	</div>
{/snippet}

<!-- InputCopy's hover is CSS group-hover on its button, which the
     scripted cursor can't trigger, so its look is mirrored here for
     [data-script-hover]: the value tints, the icon thickens, muted
     text comes up to full strength. -->
{#snippet skillCopy()}
	<InputCopy
		value={COMMAND}
		align="left"
		class="w-full max-w-[240px] [&_button[data-script-hover]_mark]:bg-[color-mix(in_oklab,var(--fluid-accent,#6B97FF)_20%,transparent)] [&_button[data-script-hover]_svg]:stroke-[2] [&_button[data-script-hover]_.text-muted-foreground]:text-foreground"
	/>
{/snippet}

<HeroCompare
	{rootRef}
	{bind}
	active={playing() ? active : null}
	cursor={playing() ? cursor : null}
	generic={genericCopy}
	skill={skillCopy}
/>
