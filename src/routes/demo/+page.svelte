<!-- Ported from mickadesign/fluid-functionalism app/demo/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the site has no playgrounds yet (lib/docs/playgrounds), so every slide is its
	// bento preview and there is no pen menu. No Compare button: /compare, which sets stock
	// shadcn components beside these, is not ported. The page is prerendered, so `?c=` is
	// read once in the browser, and the URL follows with SvelteKit's replaceState.
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { CarouselDots } from '#lib/components/ui/carousel-dots/index.js';
	import { componentList } from '#lib/docs/components.js';
	import { useReleaseMarks } from '#lib/changelog/marks.svelte.js';
	import { previewMap } from '#lib/site/bento-previews/index.js';
	import BentoCard from '#lib/site/bento-card.svelte';
	import SettingsContent from '#lib/site/settings-content.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Tooltip,
		TooltipGroup,
		TooltipPortalContainer,
	} from '#lib/components/ui/tooltip/index.js';
	import { ColorPickerPortalContainer } from '#lib/components/ui/color-picker/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';

	const SETTINGS_SLUG = 'settings';
	const BASE_WIDTH = 680;
	const BASE_HEIGHT = 420;

	// Square icon buttons follow the site-wide size step (see /docs/sizes).
	const sizeVariant = useSizeVariant();
	const iconSize = $derived(sizeVariant() === 'compact' ? 'icon-compact' : 'icon');
	const marks = useReleaseMarks();
	let cardEl = $state<HTMLDivElement | null>(null);
	let scale = $state(1);
	// Slides render at 1:1 by default — the size the component actually ships
	// at. Toggling this on scales the slide up to fill the card.
	let scaleOn = $state(false);
	let scaleEl = $state<HTMLDivElement | null>(null);
	const slideOrder = [
		'checkbox-group',
		'accordion',
		'radio-group',
		'slider',
		'ask-user-questions',
		'input-message',
		'sidebar',
		'button',
		'dropdown',
		'combobox',
		'calendar',
		'date-picker',
		'command-menu',
		'color-picker',
		'input-group',
		'switch',
		'table',
		'data-table',
		'card',
		'tabs',
		'thinking-indicator',
		'thinking-steps',
		'banner',
		'input-copy',
		'carousel-dots',
		// "Make them yours" always closes the deck, after every component.
		'__settings__',
	].filter((slug, i, all) => all.indexOf(slug) === i);

	const componentMap = new Map(componentList.map((c) => [c.slug, c]));

	type Slide =
		| { slug: string; name: string; type: 'settings' }
		| { slug: string; name: string; isNew: boolean; type: 'component' };

	const slides = $derived(
		slideOrder
			.map((slug): Slide | null => {
				if (slug === '__settings__') {
					return { slug: SETTINGS_SLUG, name: 'Make them yours', type: 'settings' };
				}
				const c = componentMap.get(slug);
				// A slide needs a static bento preview.
				if (!c || !previewMap[c.slug]) return null;
				return { slug: c.slug, name: c.name, isNew: marks.isNew(c.slug), type: 'component' };
			})
			.filter((s): s is Slide => s != null),
	);

	let currentIndex = $state(0);
	onMount(() => {
		const paramSlug = new URLSearchParams(location.search).get('c');
		const paramIndex = slides.findIndex((s) => s.slug === paramSlug);
		if (paramIndex >= 0) currentIndex = paramIndex;
	});

	function goTo(index: number) {
		if (index < 0 || index >= slides.length) return;
		currentIndex = index;
		replaceState(`/demo?c=${slides[index].slug}`, {});
	}

	$effect(() => {
		const el = cardEl;
		if (!el) return;
		const update = () => (scale = el.getBoundingClientRect().width / BASE_WIDTH);
		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	});

	// One listener for the page's life; it reads the current index when a key
	// comes, so held arrow keys keep advancing.
	onMount(() => {
		function handleKeyDown(e: KeyboardEvent) {
			// Keys typed in a preview belong to the component in it.
			if (inKeyboardScope(e.target)) return;
			if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;

			const target = e.target as HTMLElement;
			const tag = target.tagName;
			const role = target.getAttribute?.('role');
			if (
				tag === 'INPUT' ||
				tag === 'TEXTAREA' ||
				tag === 'SELECT' ||
				target.isContentEditable ||
				role === 'slider' ||
				role === 'tablist' ||
				role === 'radiogroup' ||
				role === 'listbox' ||
				role === 'menu'
			)
				return;

			const closest = target.closest?.(
				'[role=slider],[role=tablist],[role=radiogroup],[role=listbox],[role=menu],[role=menubar]',
			);
			if (closest) return;

			if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
				e.preventDefault();
				goTo(currentIndex + 1);
			} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
				e.preventDefault();
				goTo(currentIndex - 1);
			}
		}

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	});

	const current = $derived(slides[currentIndex]);
	const arrowRight = useIcon('arrow-right');
	const scaling = useIcon('scaling');
	const ArrowRight = $derived(arrowRight());
	const ScalingIcon = $derived(scaling());
	const prevSlide = $derived(currentIndex > 0 ? slides[currentIndex - 1] : null);
	const nextSlide = $derived(currentIndex < slides.length - 1 ? slides[currentIndex + 1] : null);
	const Preview = $derived(current?.type === 'component' ? previewMap[current.slug] : null);
</script>

<svelte:head>
	<title>Demo · Fluid Functionalism for Svelte</title>
</svelte:head>

<!-- The scaling stage, shared by every slide type. -->
{#snippet stage(content: import('svelte').Snippet, maxWidth = 420)}
	{@const scaleMotion = (): MotionProps => ({
		initial: false,
		animate: { scale: scaleOn ? scale : 1 },
		transition: spring.moderate,
	})}
	<!-- Keys typed in the slide reach its component, not the site's shortcuts.
	     Springs between the two scales on toggle instead of snapping, and
	     chases the resize-driven scale closely enough to feel immediate.
	     initial={false} — a slide arrives already at its scale; without this
	     every mount plays a zoom-in from 1. -->
	<div
		bind:this={scaleEl}
		data-keyboard-scope=""
		class="w-full mx-auto flex justify-center relative"
		style:transform-origin="center"
		style:max-width="{maxWidth}px"
		style={motionStyle(scaleMotion)}
		{@attach motion(scaleMotion)}
	>
		<TooltipPortalContainer value={scaleEl}>
			<ColorPickerPortalContainer value={scaleEl}>
				{@render content()}
			</ColorPickerPortalContainer>
		</TooltipPortalContainer>
	</div>
{/snippet}

<!-- Card footer controls: the scaling toggle. -->
{#snippet cardActions()}
	<div class="flex items-center gap-1">
		<Tooltip content={scaleOn ? 'Actual size' : 'Scale to fit'} side="top">
			{#snippet children(props)}
				<Button
					{...props}
					variant="ghost"
					size="icon-compact"
					aria-label={scaleOn ? 'Show preview at actual size' : 'Scale preview to fit the card'}
					aria-pressed={scaleOn}
					active={scaleOn}
					onclick={() => (scaleOn = !scaleOn)}
				>
					<ScalingIcon />
				</Button>
			{/snippet}
		</Tooltip>
	</div>
{/snippet}

{#snippet settings()}
	<SettingsContent />
{/snippet}

{#snippet slidePreview()}
	{#if Preview}
		<Preview />
	{/if}
{/snippet}

<div class="w-screen flex flex-col items-center px-6 md:px-12">
	<div class="w-full max-w-[1200px] pt-16 sm:pt-24 pb-8">
		<div class="flex items-start justify-between gap-4">
			<div class="flex flex-col gap-2">
				<h1
					class="text-site-display text-foreground leading-none"
					style:font-variation-settings={fontWeights.bold}
				>
					Fluid Functionalism
				</h1>
				<p class="text-site-body text-muted-foreground">
					Refined UI components with satisfying hover.
				</p>
				<div class="flex items-center gap-2 mt-2">
					<Button render="a" href="/docs" variant="primary" size="sm">Learn more</Button>
				</div>
			</div>
			<div class="flex items-center gap-1 shrink-0">
				<!-- Prev and next share one gliding tooltip. -->
				<TooltipGroup>
					<Tooltip
						content={prevSlide ? prevSlide.name : 'No previous'}
						shortcut={prevSlide ? '←' : undefined}
					>
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size={iconSize}
								onclick={() => goTo(currentIndex - 1)}
								disabled={!prevSlide}
								aria-label="Previous slide"
							>
								<ArrowRight class="rotate-180" />
							</Button>
						{/snippet}
					</Tooltip>
					<Tooltip
						content={nextSlide ? nextSlide.name : 'No next'}
						shortcut={nextSlide ? '→' : undefined}
					>
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size={iconSize}
								onclick={() => goTo(currentIndex + 1)}
								disabled={!nextSlide}
								aria-label="Next slide"
							>
								<ArrowRight />
							</Button>
						{/snippet}
					</Tooltip>
				</TooltipGroup>
			</div>
		</div>
	</div>
	<div
		bind:this={cardEl}
		class="w-full max-w-[1200px]"
		style:aspect-ratio="{BASE_WIDTH} / {BASE_HEIGHT}"
	>
		{#if current}
			{#key current.slug}
				{#if current.type === 'settings'}
					<BentoCard slug="" name={current.name} style="height: 100%" action={cardActions}>
						{@render stage(settings)}
					</BentoCard>
				{:else}
					<BentoCard
						slug={current.slug}
						name={current.name}
						isNew={current.isNew}
						style="height: 100%"
						action={cardActions}
					>
						{@render stage(slidePreview)}
					</BentoCard>
				{/if}
			{/key}
		{/if}
	</div>

	<!-- Progress indicator -->
	<CarouselDots
		count={slides.length}
		value={currentIndex}
		onValueChange={goTo}
		getLabel={(i) => `Go to ${slides[i].name}`}
		class="mt-10 mb-12"
	/>
</div>
