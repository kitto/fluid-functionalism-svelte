<!-- Ported from mickadesign/fluid-functionalism app/docs/card/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section waits for the playgrounds
	// (not in version 1).
	import {
		Card,
		CardGroup,
		CardHeader,
		CardTitle,
		CardDescription,
		CardContent,
		CardFooter,
		CardMedia,
		CardImage,
		CardFeature,
		CardButton,
	} from '#lib/components/ui/card/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { groupProps, cardProps, partProps, buttonProps } from '#lib/docs/api/card.js';
	import { useCardArt } from '#lib/docs/card-art.svelte.js';
	import {
		basicCode,
		gridCode,
		outlinedCode,
		separatedCode,
		promoCode,
		selectedCode,
	} from './code.js';

	// ── Demos ────────────────────────────────────────────────
	// Every example below composes the *same four feature cards* a different way —
	// swap the media, borders, columns, and actions to see how far one API stretches.
	const icons = useIcons();
	const art = useCardArt();
	const features = $derived([
		{
			icon: icons.circle,
			title: 'Fluid motion',
			description: 'Spring-tuned transitions calibrated across three tiers',
		},
		{
			icon: icons.shield,
			title: 'Accessible by default',
			description: 'Focus-visible rings and ARIA roles in every part',
		},
		{
			icon: icons.palette,
			title: 'Yours to theme',
			description: 'Swap radius, icons, and primitive at runtime',
		},
		{
			icon: icons.moon,
			title: 'Dark mode ready',
			description: 'Tokens adapt to light and dark automatically',
		},
	]);

	let dismissed = $state(false);
	let selected = $state(1);
</script>

<svelte:head>
	<title>Card · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Card"
	slug="card"
	description="shadcn's compositional card, dressed in Fluid Functionalism. Stacked, inline, or grid — borderless by default with fluid hover that previews where a click will land."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode} padding="compact">
			<!-- Borderless inline list: leading icon, a subtle divider between rows, one ghost
			     action trailing on the right. -->
			<div class="w-full max-w-[520px]">
				<CardGroup orientation="inline">
					{#each features as f (f.title)}
						<Card onclick={() => {}}>
							<CardMedia icon={f.icon} />
							<CardHeader>
								<CardTitle>{f.title}</CardTitle>
								<CardDescription>{f.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton>Connect</CardButton>
							</CardFooter>
						</Card>
					{/each}
				</CardGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Grid: 2-D fluid hover">
		<ComponentPreview code={gridCode} padding="compact">
			<!-- Two-column grid of image tiles with primary + secondary actions; the magnetic
			     highlight follows the card under the pointer across rows and columns. -->
			<div class="w-full max-w-[560px]">
				<CardGroup columns={2} border="outlined" separated>
					{#each features as f (f.title)}
						<Card onclick={() => {}}>
							<CardImage src={art.banner} />
							<CardHeader>
								<CardTitle>{f.title}</CardTitle>
								<CardDescription>{f.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
								<CardButton variant="secondary">Learn more</CardButton>
							</CardFooter>
						</Card>
					{/each}
				</CardGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Outlined group">
		<ComponentPreview code={outlinedCode} padding="compact">
			<!-- One shared outlined frame, rows split by dividers: leading logo, primary action. -->
			<div class="w-full max-w-[520px]">
				<CardGroup orientation="inline" border="outlined">
					{#each features as f (f.title)}
						<Card onclick={() => {}}>
							<CardMedia logo={art.thumb} />
							<CardHeader>
								<CardTitle>{f.title}</CardTitle>
								<CardDescription>{f.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
							</CardFooter>
						</Card>
					{/each}
				</CardGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Separated tiles">
		<ComponentPreview code={separatedCode} padding="compact">
			<!-- Separated inline tiles with a full-height image and a full action row that
			     drops below the text (primary, secondary, ghost). -->
			<div class="w-full max-w-[560px]">
				<CardGroup orientation="inline" separated>
					{#each features as f (f.title)}
						<Card onclick={() => {}} image={{ src: art.banner }}>
							<CardHeader>
								<CardTitle>{f.title}</CardTitle>
								<CardDescription>{f.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
								<CardButton variant="secondary">Learn more</CardButton>
								<CardButton>Connect</CardButton>
							</CardFooter>
						</Card>
					{/each}
				</CardGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Fully yours — compose anything">
		<ComponentPreview code={promoCode} padding="compact">
			{#if dismissed}
				<button
					type="button"
					onclick={() => (dismissed = false)}
					class="text-site-body text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
				>
					Restore card
				</button>
			{:else}
				<div class="w-full max-w-[300px]">
					<Card
						dismissible
						onDismiss={() => (dismissed = true)}
						class="border border-border/60 overflow-hidden rounded-xl"
					>
						<CardImage src={art.banner} />
						<CardHeader>
							<CardTitle>Meet the new Card component</CardTitle>
						</CardHeader>
						<CardContent class="flex flex-col gap-3">
							<CardFeature
								icon={icons.paintbrush}
								title="Always pixel-perfect"
								description="Renders your design exactly — token-driven and crisp in light and dark, at any radius"
							/>
							<CardFeature
								icon={icons['square-library']}
								title="Stacked, inline, or grid"
								description="One compositional API — borderless by default, with separated tiles or a shared frame"
							/>
						</CardContent>
						<CardFooter>
							<CardButton variant="primary">Get started</CardButton>
							<CardButton variant="ghost">Learn more</CardButton>
						</CardFooter>
					</Card>
				</div>
			{/if}
		</ComponentPreview>
	</DocSection>

	<DocSection title="Selected">
		<ComponentPreview code={selectedCode} padding="compact">
			<!-- Clickable selection: one card carries the persistent fill, its title bolds,
			     and the group drops the dividers around it so the fill reads clean. -->
			<div class="w-full max-w-[520px]">
				<CardGroup orientation="inline">
					{#each features as f, i (f.title)}
						<Card label={f.title} selected={selected === i} onclick={() => (selected = i)}>
							<CardMedia icon={f.icon} />
							<CardHeader>
								<CardTitle>{f.title}</CardTitle>
								<CardDescription>{f.description}</CardDescription>
							</CardHeader>
						</Card>
					{/each}
				</CardGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Card">
		<PropsTable props={cardProps} />
	</DocSection>

	<DocSection title="API Reference — CardGroup">
		<PropsTable props={groupProps} />
	</DocSection>

	<DocSection title="API Reference — Parts">
		<PropsTable props={partProps} />
	</DocSection>

	<DocSection title="API Reference — CardButton">
		<PropsTable props={buttonProps} />
	</DocSection>
</DocPage>
