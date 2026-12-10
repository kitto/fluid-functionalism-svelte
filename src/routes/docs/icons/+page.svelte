<!-- Ported from mickadesign/fluid-functionalism app/docs/icons/page.tsx @ d26eb157 -->
<script lang="ts" module>
	import { fluidIcons } from '#lib/icons-fluid/index.js';
	import type { IconName } from '#lib/icon-context/index.js';
	import { fluidDocsIcons } from '#lib/docs/icons/icons-fluid-docs.js';
	import { ICONS_SITE, withPageStroke } from '#lib/docs/icons/sections.svelte.js';

	// The icon site, tagged so its analytics count the visits that come from here.
	const ICONS_LINK = `${ICONS_SITE}/?utm_source=fluidfunctionalism&utm_medium=docs`;

	// The page draws Fluid whatever the site's icon setting: it's the set's page.
	// Icons follow the stroke the weights tile's sliders set, in that section only.
	const ICONS = Object.fromEntries(
		Object.entries({ ...fluidIcons, ...fluidDocsIcons }).map(([name, Icon]) => [
			name,
			withPageStroke(Icon),
		]),
	);
	const SLOTS = Object.keys(ICONS) as IconName[];

	// The count tile's background: icons adrift, kept to the edges so the line
	// reads. Left and top are the icon's centre, in percent of the tile.
	const DRIFT: { slot: string; x: number; y: number; size: number; turn: number }[] = [
		{ slot: 'search', x: 5, y: 4, size: 36, turn: -12 },
		{ slot: 'bell', x: 21, y: 14, size: 24, turn: 8 },
		{ slot: 'folder', x: 37, y: 2, size: 32, turn: 6 },
		{ slot: 'calendar', x: 54, y: 15, size: 26, turn: -8 },
		{ slot: 'mail', x: 69, y: 3, size: 36, turn: 10 },
		{ slot: 'heart', x: 85, y: 13, size: 28, turn: -6 },
		{ slot: 'star', x: 97, y: 40, size: 34, turn: 12 },
		{ slot: 'user', x: 89, y: 58, size: 24, turn: -10 },
		{ slot: 'home', x: 93, y: 84, size: 30, turn: 8 },
		{ slot: 'image', x: 75, y: 95, size: 36, turn: -6 },
		{ slot: 'lock', x: 59, y: 84, size: 24, turn: 10 },
		{ slot: 'globe', x: 43, y: 98, size: 32, turn: -8 },
		{ slot: 'tag', x: 27, y: 86, size: 26, turn: 12 },
		{ slot: 'settings', x: 10, y: 96, size: 34, turn: 6 },
		{ slot: 'rocket', x: 0, y: 50, size: 30, turn: -10 },
	];
</script>

<script lang="ts">
	// Svelte: DriftingIcons is the snippet below; its icons take `rotate` as the first frame of
	// their motion (upstream sets it in `style`), so the server draws them turned too.
	import { fontWeights } from '#lib/font-weight.js';
	import { IconProvider, useIcons } from '#lib/icon-context/index.js';
	import { motion, motionStyle, useReducedMotion, type MotionProps } from '#lib/motion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import DocPage from '#lib/docs/doc-page.svelte';
	import Backdrop from '#lib/docs/icons/backdrop.svelte';
	import IconsSections from '#lib/docs/icons/icons-sections.svelte';
	import SectionHeading from '#lib/docs/icons/section-heading.svelte';
	import SkillFilm from '#lib/docs/icons/skill-film.svelte';
	import SkillRules from '#lib/docs/icons/skill-rules.svelte';
	import StrokeWeight from '#lib/docs/icons/stroke-weight.svelte';
	import { useAccentArt } from '#lib/docs/icons/sections.svelte.js';

	let stroke = $state(1.5);
	const icons = useIcons();
	const ArrowRight = $derived(icons['arrow-right']);
	const art = useAccentArt();
	const still = $derived.by(useReducedMotion());
</script>

<svelte:head>
	<title>Icons · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet driftingIcons()}
	<span aria-hidden="true" class="pointer-events-none absolute inset-0">
		{#each DRIFT as { slot, x, y, size, turn }, i (slot)}
			{@const Icon = ICONS[slot]}
			{#if Icon}
				{@const m = (): MotionProps => ({
					initial: { y: 0, rotate: turn },
					// A slow bob, each icon on its own period so they never move as one.
					animate: still
						? undefined
						: { y: [0, i % 2 ? 6 : -6, 0], rotate: [turn, turn + (i % 2 ? -4 : 4), turn] },
					transition: {
						duration: 5 + (i % 5),
						repeat: Infinity,
						ease: 'easeInOut',
						delay: -i * 0.7,
					},
				})}
				<span
					class="absolute"
					style={motionStyle(
						m,
						`left: ${x}%; top: ${y}%; margin-left: ${-size / 2}px; margin-top: ${-size / 2}px; color: rgb(255 255 255 / 0.4)`,
					)}
					{@attach motion(m)}
				>
					<Icon {size} />
				</span>
			{/if}
		{/each}
	</span>
{/snippet}

<DocPage
	title="Icons"
	description="Icons drawn to match the components. Their corners follow the Radius setting, so icons and interface change together."
	slug="icons"
	showInstall={false}
>
	{#snippet intro()}
		The ones the components use are free. Need an icon that isn't in the set? Your coding agent
		draws it in the same style.
		<!-- The way to the icon site, as the page's one
		     primary button, on its own line under the intro. -->
		<span class="mt-5 block">
			<Button render="a" href={ICONS_LINK} trailingIcon={ArrowRight}
				>Discover the full library</Button
			>
		</span>
	{/snippet}
	<StrokeWeight {stroke} onStrokeChange={(s) => (stroke = s)} scope="section">
		<IconProvider icons={ICONS}>
			<IconsSections slots={SLOTS} headings="docs">
				{#snippet sizesEnd()}
					<!-- The size of the full library: the accent tile, its one line in white. -->
					<Backdrop
						art={art()}
						class="aspect-auto flex items-center justify-center px-8 py-16 text-center md:col-span-2"
					>
						{@render driftingIcons()}
						<h2
							class="font-heading-display relative text-[34px] leading-[1.15]"
							style:color="#fff"
							style:font-variation-settings={fontWeights.semibold}
						>
							1,000+ icons, and counting
						</h2>
					</Backdrop>
				{/snippet}
				{#snippet end()}
					<SkillFilm />
					<!-- The film's call to action: the page's regular button, under its steps. -->
					<div class="md:col-span-2">
						<Button render="a" href={ICONS_LINK} trailingIcon={ArrowRight}
							>Learn more about the skill</Button
						>
					</div>
					<SectionHeading title="What you get" />
					<SkillRules />
					<div class="md:col-span-2">
						<Button render="a" href={ICONS_LINK} trailingIcon={ArrowRight}
							>See everything included</Button
						>
					</div>
				{/snippet}
			</IconsSections>
		</IconProvider>
	</StrokeWeight>
</DocPage>
