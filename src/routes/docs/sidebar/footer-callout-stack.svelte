<!-- Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/sidebar.tsx @ d26eb157 (FooterCalloutStack) -->
<script lang="ts" module>
	// ── Stacked footer callouts ──────────────────────────────
	// Sonner-style pile, on the queued-message stack's geometry: cards peek out
	// 12px apiece behind the front one, scaling down a step each, capped at two
	// visible peeks. Only the INLINE pile fans out on hover (banner cards are too
	// tall to fan inside a footer); either way, dismissing the front card is what
	// reveals (and promotes) the one below. Each card keeps its own step of the
	// brand-blue mesh, so the pile reads as one family with depth. The container
	// is IN FLOW — the footer sits at the column's bottom.
	import type { IconName } from '#lib/icon-context/index.js';

	const CALLOUT_STACK: readonly {
		id: string;
		icon: IconName;
		title: string;
		desc: string;
	}[] = [
		{
			id: 'sidebar',
			icon: 'panel-left',
			title: 'Sidebar is here',
			desc: 'New in Fluid Functionalism',
		},
		{ id: 'stars', icon: 'star', title: '500 stars', desc: 'Find the hidden mosaic' },
		{
			id: 'motion',
			icon: 'play',
			title: 'Motion guidelines',
			desc: 'Three spring tiers, one page',
		},
	];

	const CALLOUT_PEEK = 12;
	const CALLOUT_SCALE = 0.05;
	const CALLOUT_GAP = 4;
	const CALLOUT_MAX_PEEK = 2;
	/** Brand-mesh intensity per card (by its place in CALLOUT_STACK — a card
	 *  keeps its own tint when promotion moves it forward). */
	const CALLOUT_MESH_STEPS = [1, 0.4, 0.66] as const;
	/** The inline tile's flat equivalent of the same ladder (the second card is
	 *  the lightest, so the pile alternates instead of just fading back). */
	const CALLOUT_TILE_TINTS = ['bg-[#6B97FF]/25', 'bg-[#6B97FF]/[0.08]', 'bg-[#6B97FF]/15'] as const;

	/** Scales every opacity stop in the card playground's brand-blue mesh, so
	 *  one asset yields the whole intensity ladder. */
	function meshAt(src: string, k: number): string {
		return src.replace(
			/(stop-opacity='|fill-opacity=')([0-9.]+)/g,
			(_, prefix, value) => `${prefix}${Math.round(Number(value) * k * 1000) / 1000}`,
		);
	}
	/** Height fallbacks until the first card is measured. */
	const CALLOUT_INLINE_H = 64;
	const CALLOUT_BANNER_H = 180;
</script>

<script lang="ts">
	// Svelte: the pile is a keyed each with `out:presence` for AnimatePresence, and
	// presenceGroup for its `initial={false}`.
	import { untrack } from 'svelte';
	import {
		Card,
		CardGroup,
		CardHeader,
		CardTitle,
		CardDescription,
		CardMedia,
		CardImage,
	} from '#lib/components/ui/card/index.js';
	import { useSurface } from '#lib/surface-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { surfaceClasses, surfaceHoverClasses } from '#lib/surface-classes.js';
	import { spring } from '#lib/springs.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { CARD_BANNER as BANNER } from '#lib/docs/card-art.js';

	let { variant, onEmpty }: { variant: 'inline' | 'banner'; onEmpty: () => void } = $props();

	const substrate = useSurface();
	const shape = useShape();
	const icons = useIcons();
	const group = presenceGroup();
	let cards = $state([...CALLOUT_STACK]);
	// Banner cards never fan out — a hover-expanded pile of banners would
	// swallow the whole rail. The inline pile expands under the pointer.
	let hovered = $state(false);
	const expanded = $derived(variant === 'inline' && hovered);

	// Cards share one anatomy, so the FRONT card's measured height drives the
	// whole pile's geometry — a banner's height follows the rail's width
	// (aspect-ratio image), so it can't be a constant. offsetHeight, not
	// getBoundingClientRect: the /demo card scales this preview.
	// Svelte: each wrapper's attachment measures only while its card is in front.
	const frontId = $derived(cards[0]?.id);
	let cardH = $state(untrack(() => (variant === 'banner' ? CALLOUT_BANNER_H : CALLOUT_INLINE_H)));
	function measureFront(id: string) {
		return (el: HTMLElement) => {
			if (id !== frontId || typeof ResizeObserver === 'undefined') return;
			const measure = () => {
				if (el.offsetHeight) cardH = el.offsetHeight;
			};
			measure();
			const ro = new ResizeObserver(measure);
			ro.observe(el);
			return () => ro.disconnect();
		};
	}

	const level = $derived(Math.min(substrate() + 1, 8));
	const surface = $derived(
		`${shape.container} overflow-hidden transition-[background-color,box-shadow] duration-80 ${surfaceClasses(
			level,
			2,
		)} ${surfaceHoverClasses(level + 1, 3)} shadow-[var(--shadow-2-inset)] hover:shadow-[var(--shadow-3-inset)]`,
	);

	const n = $derived(cards.length);
	const collapsedH = $derived(
		cardH + Math.min(Math.max(n - 1, 0), CALLOUT_MAX_PEEK) * CALLOUT_PEEK,
	);
	const expandedH = $derived(n * cardH + Math.max(n - 1, 0) * CALLOUT_GAP);

	function dismiss(id: string) {
		const next = cards.filter((c) => c.id !== id);
		cards = next;
		if (next.length === 0) onEmpty();
	}
</script>

<!-- Measured heights, never an animated "auto" — the /demo card scales this
     preview. -->
<div
	class="relative"
	role="presentation"
	{@attach group.attach}
	{@attach motion(() => ({
		animate: { height: expanded ? expandedH : collapsedH },
		transition: { ...spring.moderate, bounce: 0 },
	}))}
	onmouseenter={() => (hovered = true)}
	onmouseleave={() => (hovered = false)}
>
	{#each cards as c, i (c.id)}
		{@const peek = Math.min(i, CALLOUT_MAX_PEEK)}
		{@const cardMotion = (): MotionProps => ({
			initial: group.initial({ opacity: 0, y: 14, scale: 0.96 }),
			animate: expanded
				? { y: -i * (cardH + CALLOUT_GAP), scale: 1, opacity: 1 }
				: {
						y: -peek * CALLOUT_PEEK,
						scale: 1 - peek * CALLOUT_SCALE,
						opacity: i <= CALLOUT_MAX_PEEK ? 1 : 0,
					},
			transition: spring.moderate,
		})}
		<!-- The tint follows the CARD, not the slot — promotion keeps it. -->
		{@const step = CALLOUT_STACK.findIndex((x) => x.id === c.id)}
		{@const Icon = icons[c.icon]}
		<div
			{@attach measureFront(c.id)}
			class="absolute inset-x-0 bottom-0"
			style:transform-origin="bottom center"
			style:z-index={100 - i}
			style={motionStyle(cardMotion)}
			{@attach motion(cardMotion)}
			out:presence={{ exit: { opacity: 0, scale: 0.9, transition: { duration: 0.12 } } }}
		>
			{#snippet card()}
				<Card
					size="compact"
					dismissible
					onDismiss={() => dismiss(c.id)}
					href="/docs/sidebar"
					label={`${c.title} — ${c.desc}`}
					class={`${surface} min-h-0${variant === 'inline' ? ' pl-2.5' : ''}`}
				>
					{#if variant === 'banner'}
						<CardImage
							src={meshAt(BANNER, CALLOUT_MESH_STEPS[step] ?? 0.4)}
							class="aspect-[2/1] max-h-28"
						/>
					{:else}
						<!-- Full brand color on the glyph — the tinted tile carries
						     the intensity step, the icon stays at full strength. The
						     [&_svg] variant out-specifies CardMedia's own muted color. -->
						<CardMedia
							icon={Icon}
							size={18}
							class={`${CALLOUT_TILE_TINTS[step] ?? CALLOUT_TILE_TINTS[2]} [&_svg]:text-[#6B97FF]`}
						/>
					{/if}
					<CardHeader class={variant === 'banner' ? 'gap-0 pt-3' : 'gap-[2px] py-3'}>
						<CardTitle class="truncate">{c.title}</CardTitle>
						<CardDescription
							class="truncate text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)]"
						>
							{c.desc}
						</CardDescription>
					</CardHeader>
				</Card>
			{/snippet}
			{#if variant === 'inline'}
				<CardGroup orientation="inline" fluidHover={false}>{@render card()}</CardGroup>
			{:else}
				{@render card()}
			{/if}
		</div>
	{/each}
</div>
