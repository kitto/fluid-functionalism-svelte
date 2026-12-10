<!-- Ported from mickadesign/fluid-functionalism app/docs/reveal/demos.tsx @ d26eb157 (PresetDemo) -->
<script lang="ts">
	// The demos: 1 window per preset, 2 intensities each.
	// Svelte: useInView({ once: true, amount: 0.5 }) is motion's vanilla `inView`, stopped after
	// the first entry.
	import { inView } from 'motion';
	import { useIcon } from '#lib/icon-context/index.js';
	import { cn } from '#lib/utils.js';
	import type { RevealPresetName } from '#lib/reveal/presets.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import { PRESET_SPECS } from '#lib/docs/api/reveal.js';
	import LandingPage from './landing-page.svelte';
	import ProductApp from './product-app.svelte';

	type Preset = 'Landing' | 'Product';
	const INTENSITIES = ['Default', 'Subtle'] as const;
	type Intensity = (typeof INTENSITIES)[number];

	let { preset }: { preset: Preset } = $props();

	let intensity = $state<Intensity>('Default');
	let run = $state(0);
	let scrollEl = $state<HTMLDivElement | null>(null);
	// Plays only once half of it is on screen, so a visitor who scrolls to
	// it sees it run instead of its end state.
	let seen = $state(false);
	const replayIcon = useIcon('rotate-ccw');

	const className = $derived(
		`reveal-${preset.toLowerCase()}${intensity === 'Subtle' ? '-subtle' : ''}` as RevealPresetName,
	);
	const restart = () => scrollEl?.scrollTo({ top: 0 });

	function watchSeen(node: HTMLElement) {
		const stop = inView(
			node,
			() => {
				seen = true;
				stop();
			},
			{ amount: 0.5 },
		);
		return stop;
	}
</script>

<!-- The class in use and the values it sets, in 1 quiet row. -->
{#snippet spec(label: string, value: string)}
	<div class="flex flex-col gap-0.5">
		<span class="text-site-caption text-muted-foreground">{label}</span>
		<span class="font-mono text-site-caption whitespace-nowrap text-foreground">
			{value}
		</span>
	</div>
{/snippet}

<!-- The preview's own header (Preview / Code / Inspect) gives way to the
     demo's controls: the intensity on the left, Replay on the right. -->
<ComponentPreview hideHeader padding="none">
	<div class="flex w-full flex-col self-stretch">
		<div class="flex w-full items-center gap-3 border-b border-border/60 px-3 py-3">
			<Tabs
				idPrefix={`reveal-${preset.toLowerCase()}`}
				selectedIndex={INTENSITIES.indexOf(intensity)}
				onSelect={(i) => {
					intensity = INTENSITIES[i];
					restart();
				}}
			>
				{#each INTENSITIES as label, i (label)}
					<TabsItem index={i} {label} />
				{/each}
			</Tabs>
			<Button
				class="ml-auto"
				leadingIcon={replayIcon()}
				onclick={() => {
					restart();
					run += 1;
				}}
			>
				Replay
			</Button>
		</div>
		<!-- The page itself, edge to edge in the preview. -->
		<!-- Svelte: focusable as upstream, so the keyboard can scroll the demo. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			bind:this={scrollEl}
			{@attach watchSeen}
			tabindex="0"
			role="region"
			aria-label="{preset} demo"
			class={cn(
				'w-full overflow-y-auto bg-background outline-none',
				preset === 'Landing' ? 'h-[560px]' : 'h-[500px]',
			)}
		>
			{#if seen}
				{#key `${className}-${run}`}
					{#if preset === 'Landing'}
						<LandingPage class={className} />
					{:else}
						<ProductApp mainClassName={className} />
					{/if}
				{/key}
			{/if}
		</div>
		<div class="border-t border-border/60 px-4 py-4 sm:px-6">
			<div class="flex flex-wrap gap-x-10 gap-y-3">
				{@render spec('Class', `.${className}`)}
				{#each PRESET_SPECS[className] as s (s.label)}
					{@render spec(s.label, s.value)}
				{/each}
			</div>
		</div>
	</div>
</ComponentPreview>
