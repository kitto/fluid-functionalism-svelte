<!-- Ported from mickadesign/fluid-functionalism app/docs/motion/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: `<motion.div layout>` balls slide with layoutSlide (src/lib/docs/layout-slide.ts),
	// the modal exits with `out:presence`, and component chips link only to pages this site has.
	// The code samples show the same tokens wired through the Svelte motion adapter.
	import type { AnimationOptions } from 'motion';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import Code from '#lib/docs/code.svelte';
	import { layoutSlide } from '#lib/docs/layout-slide.js';
	import { PORTED_DOCS } from '#lib/docs/nav.js';
	import { SPRING_TOKENS_CODE, MODAL_CODE } from './code.js';

	const REFERENCE_TIERS = [
		{
			key: 'fast',
			trackWidth: 'w-1/3',
			enterToken: 'spring.fast',
			exitToken: 'spring.fast.exit',
			enterMeta: '0.08s',
			exitMeta: '0.06s',
			enterTransition: spring.fast,
			exitTransition: spring.fast.exit,
			components: [
				{ label: 'Fluid hover', slug: '/docs/fluid-hover' },
				{ label: 'Focus rings', slug: null },
				{ label: 'Checkbox', slug: '/docs/checkbox-group' },
				{ label: 'Radio', slug: '/docs/radio-group' },
				{ label: 'Tooltip', slug: '/docs/tooltip' },
				{ label: 'Table rows', slug: '/docs/table' },
				{ label: 'Card grid', slug: '/docs/card' },
				{ label: 'Input copy', slug: '/docs/input-copy' },
				{ label: 'Slider', slug: '/docs/slider' },
				{ label: 'Select', slug: '/docs/select' },
				{ label: 'Combobox', slug: '/docs/combobox' },
				{ label: 'Command menu', slug: '/docs/command-menu' },
				{ label: 'Color picker', slug: '/docs/color-picker' },
				{ label: 'Date picker', slug: '/docs/date-picker' },
				{ label: 'Accordion', slug: '/docs/accordion' },
			],
		},
		{
			key: 'moderate',
			trackWidth: 'w-2/3',
			enterToken: 'spring.moderate',
			exitToken: 'spring.moderate.exit',
			enterMeta: '0.16s bounce 0',
			exitMeta: '0.12s',
			enterTransition: spring.moderate,
			exitTransition: spring.moderate.exit,
			components: [
				{ label: 'Dropdown', slug: '/docs/dropdown' },
				{ label: 'Tabs indicator', slug: '/docs/tabs' },
				{ label: 'Carousel dots', slug: '/docs/carousel-dots' },
				{ label: 'Calendar month', slug: '/docs/calendar' },
				{ label: 'Banner dismiss', slug: '/docs/banner' },
				{ label: 'Switch thumb', slug: '/docs/switch' },
				{ label: 'Chat bubbles', slug: '/docs/chat-message' },
				{ label: 'Mobile drawer', slug: null },
				{ label: 'Sidebar', slug: '/docs/sidebar' },
				{ label: 'Selection merge / split', slug: '/docs/checkbox-group' },
				{ label: 'Reveal (product)', slug: '/docs/reveal' },
			],
		},
		{
			key: 'slow',
			trackWidth: 'w-full',
			enterToken: 'spring.slow',
			exitToken: 'spring.slow.exit',
			enterMeta: '0.24s bounce 0.12',
			exitMeta: '0.16s',
			enterTransition: spring.slow,
			exitTransition: spring.slow.exit,
			components: [
				{ label: 'Dialog', slug: '/docs/dialog' },
				{ label: 'Ask-user questions', slug: '/docs/ask-user-questions' },
				{ label: 'Thinking steps', slug: '/docs/thinking-steps' },
				{ label: 'Reveal (landing)', slug: '/docs/reveal' },
			],
		},
	] as const;

	/** A chip links only to a page this site has. */
	const linkFor = (slug: string | null) =>
		slug && PORTED_DOCS.has(slug.replace('/docs/', '')) ? slug : null;

	// ms to wait before reversing (covers spring settle + tiny pause)
	const ENTER_SETTLE = { fast: 220, moderate: 400, slow: 560 } as const;
	// ms the exit takes (blocks re-clicks until done)
	const EXIT_SETTLE = { fast: 150, moderate: 200, slow: 250 } as const;

	const shape = useShape();
	const round = $derived(shape.variant === 'sharp' ? 'rounded-none' : 'rounded-full');

	let atEnds = $state([false, false, false]);
	let transitions = $state<AnimationOptions[]>([spring.fast, spring.moderate, spring.slow]);
	let busy = $state([false, false, false]);

	function fire(i: number) {
		if (busy[i]) return;
		const tier = REFERENCE_TIERS[i];
		const k = tier.key;

		// Enter: L → R
		busy[i] = true;
		transitions[i] = tier.enterTransition;
		atEnds[i] = true;

		// Exit: R → L (after spring settles)
		setTimeout(() => {
			transitions[i] = tier.exitTransition;
			atEnds[i] = false;
			setTimeout(() => {
				busy[i] = false;
			}, EXIT_SETTLE[k]);
		}, ENTER_SETTLE[k]);
	}

	const SPRING_TIERS = [
		{ key: 'fast', token: spring.fast, meta: '0.08s · bounce 0', usage: 'hover, fades' },
		{ key: 'moderate', token: spring.moderate, meta: '0.16s · bounce 0', usage: 'dropdowns, tabs' },
		{ key: 'slow', token: spring.slow, meta: '0.24s · bounce 0.12', usage: 'dialogs, drawers' },
	] as const;

	let atEnd = $state(false);

	// Independent state per side, so you can toggle one, then the other, and feel
	// the difference back to back rather than all at once.
	let openSame = $state(false);
	let openFaster = $state(false);
	const labelClass =
		'flex items-center justify-center gap-2 text-site-caption text-muted-foreground';

	// Svelte: the examples import the motion adapter (`$lib/motion`) where upstream's import the
	// motion package, so the page installs that item with the springs.
	const MOTION_INSTALL = ['springs', 'motion'];
	const MOTION_INSTALL_NOTE =
		'Installs the springs lib — the fast / moderate / slow spring presets every component animates with — and the motion adapter the examples below import.';
	const overlayMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		transition: spring.slow,
	});
	const modalMotion = (): MotionProps => ({
		initial: { opacity: 0, scale: 0.95 },
		animate: { opacity: 1, scale: 1 },
		transition: spring.slow,
	});
</script>

{#snippet modalFrame(open: boolean, exitTransition: AnimationOptions)}
	<div
		aria-hidden="true"
		class="relative flex h-[200px] w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-background"
	>
		{#if open}
			<!-- subtle backdrop -->
			<div
				class="absolute inset-0 bg-foreground/5"
				style={motionStyle(overlayMotion)}
				{@attach motion(overlayMotion)}
				out:presence={{ exit: { opacity: 0, transition: exitTransition } }}
			></div>
			<!-- modal card -->
			<div
				class="relative z-10 flex w-4/5 flex-col gap-2.5 rounded-xl border border-border bg-card p-4 shadow-xl"
				style={motionStyle(modalMotion)}
				{@attach motion(modalMotion)}
				out:presence={{ exit: { opacity: 0, scale: 0.95, transition: exitTransition } }}
			>
				<!-- close affordance -->
				<div class="absolute right-3 top-3 h-4 w-4 rounded-full bg-foreground/10"></div>
				<!-- title -->
				<div class="h-3 w-1/2 rounded-full bg-foreground/10"></div>
				<!-- body -->
				<div class="mt-1 h-2 w-full rounded-full bg-foreground/6"></div>
				<div class="h-2 w-full rounded-full bg-foreground/6"></div>
				<div class="h-2 w-2/5 rounded-full bg-foreground/6"></div>
				<!-- footer actions -->
				<div class="mt-3 flex justify-end gap-2">
					<div class="h-6 w-16 rounded-md bg-foreground/10"></div>
					<div class="h-6 w-16 rounded-md bg-foreground/10"></div>
				</div>
			</div>
		{/if}
	</div>
{/snippet}

<DocPage
	title="Motion"
	slug="motion"
	installSlug={MOTION_INSTALL}
	installNote={MOTION_INSTALL_NOTE}
	description="Three spring speeds, exits a little faster than entrances, and one fluid hover shared by every list. Pick a speed, wire it in — every component follows the same pattern."
>
	<DocSection title="Three speeds">
		<p class="text-site-body text-muted-foreground">
			All animations come from one of three springs in <Code>lib/springs</Code>. Hover states and
			small toggles use <Code>fast</Code>. Dropdowns and tabs use <Code>moderate</Code>. Dialogs and
			drawers use <Code>slow</Code>. No component invents its own timing, so things you've never
			thought about together will move at the same pace. <Code>moderate</Code> is critically damped —
			it lands exactly with no overshoot, so it also carries panels and sheets that must settle precisely
			(the mobile drawer, the merged selection backgrounds).
		</p>
		<ComponentPreview code={SPRING_TOKENS_CODE} onReplay={() => (atEnd = !atEnd)}>
			<div class="flex w-full max-w-md flex-col gap-5">
				{#each SPRING_TIERS as { key, token, meta, usage } (key)}
					<div class="flex flex-col gap-1.5">
						<div class="flex items-baseline gap-2 text-site-body">
							<span class="text-foreground" style:font-variation-settings={fontWeights.semibold}>
								{key}
							</span>
							<span class="font-mono text-[11px] leading-3.5 text-muted-foreground">
								{meta}
							</span>
							<span class="ml-auto hidden text-site-caption text-muted-foreground sm:inline">
								{usage}
							</span>
						</div>
						<button
							onclick={() => (atEnd = !atEnd)}
							aria-label="Run the {key} spring"
							class={cn(
								'flex h-10 w-full cursor-pointer items-center bg-muted px-1 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
								round,
								atEnd ? 'justify-end' : 'justify-start',
							)}
						>
							<div
								{@attach layoutSlide(() => ({ transition: token }))}
								class={cn('h-8 w-8 bg-foreground', round)}
							></div>
						</button>
					</div>
				{/each}
				<p class="text-center text-site-caption text-muted-foreground">
					Click a track (or replay) to fire all three springs.
				</p>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Slow in, faster out">
		<p class="text-site-body text-muted-foreground">
			Both modals open on <Code>spring.slow</Code>. The only difference is the close: the left exits
			on the same <Code>spring.slow</Code>, the right on <Code>spring.slow.exit</Code> — one tier faster.
			Toggle the left one first. That slight drag on the way out is exactly what you're trying to avoid.
		</p>
		<ComponentPreview code={MODAL_CODE} minHeightClass="min-h-[320px]">
			<div class="flex w-full max-w-2xl flex-col items-center gap-4">
				<div class="grid w-full gap-5 sm:grid-cols-2">
					<!-- Same exit time -->
					<div class="flex flex-col items-center gap-3">
						{@render modalFrame(openSame, { duration: 0.4 })}
						<Button
							variant="secondary"
							size="sm"
							aria-label="Toggle the modal with the same exit speed"
							onclick={() => (openSame = !openSame)}
						>
							Toggle modal
						</Button>
						<span class={labelClass}>
							<span aria-hidden="true">❌</span> Same exit time — drags on the way out
						</span>
					</div>
					<!-- Faster exit -->
					<div class="flex flex-col items-center gap-3">
						{@render modalFrame(openFaster, spring.slow.exit)}
						<Button
							variant="secondary"
							size="sm"
							aria-label="Toggle the modal with the faster exit speed"
							onclick={() => (openFaster = !openFaster)}
						>
							Toggle modal
						</Button>
						<span class={labelClass}>
							<span aria-hidden="true">✅</span> Faster exit — gone a tier quicker
						</span>
					</div>
				</div>
				<p class="text-center text-site-caption text-muted-foreground">
					Toggle one, then the other — both open on <span class="font-mono">spring.slow</span>; only
					the close differs.
				</p>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="All tokens">
		<p class="text-site-body text-muted-foreground">
			Click a track to see it. The ball enters right on the spring, then returns left on the exit
			tween. Everything lives in <Code>lib/springs</Code> — duration values belong there, not scattered
			through component code.
		</p>
		<div class="flex flex-col">
			{#each REFERENCE_TIERS as { key, trackWidth, enterToken, exitToken, enterMeta, exitMeta, components }, i (key)}
				<div class={cn('flex flex-col gap-4 py-6', i > 0 && 'border-t border-border')}>
					<div class="flex flex-col gap-0.5">
						<span
							class="text-site-body text-foreground"
							style:font-variation-settings={fontWeights.semibold}
						>
							{key}
						</span>
						<span class="text-site-caption text-muted-foreground">
							→ <code class="font-mono">{enterToken}</code>
							{enterMeta}
						</span>
						<span class="text-site-caption text-muted-foreground">
							← <code class="font-mono">{exitToken}</code>
							{exitMeta}
						</span>
					</div>

					<!-- Track constrained to tier width -->
					<button
						onclick={() => fire(i)}
						aria-label="Play {key} enter then exit"
						class={cn(
							'flex h-7 cursor-pointer items-center bg-muted px-0.5 outline-none',
							round,
							'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
							trackWidth,
							atEnds[i] ? 'justify-end' : 'justify-start',
						)}
					>
						<div
							{@attach layoutSlide(() => ({ transition: transitions[i] }))}
							class={cn('h-6 w-6 bg-foreground', round)}
						></div>
					</button>

					<!-- Component chips — links where a page exists -->
					<div class="flex flex-wrap gap-x-3 gap-y-1">
						{#each components as { label, slug } (label)}
							{@const href = linkFor(slug)}
							{#if href}
								<a
									{href}
									class="text-site-body text-muted-foreground transition-colors hover:text-foreground"
								>
									{label}
								</a>
							{:else}
								<span class="text-site-body text-muted-foreground">{label}</span>
							{/if}
						{/each}
					</div>
				</div>
			{/each}
		</div>

		<h3
			class="mt-8 text-site-subtitle text-foreground"
			style:font-variation-settings={fontWeights.semibold}
		>
			Reduced motion
		</h3>
		<p class="text-site-body text-muted-foreground">
			All springs respect the OS setting. Wrap the app tree in <Code
				>&lt;MotionConfig reducedMotion="user"&gt;</Code
			> and when the user turns on reduced motion, the position changes drop out and only the opacity
			fades remain.
		</p>
	</DocSection>
</DocPage>
