<!-- Ported from mickadesign/fluid-functionalism app/docs/reveal/demos.tsx @ 6c7bfa59 (LandingPage) -->
<script lang="ts">
	/** The landing page. Nav and footer sit outside the preset, so they stay put. */
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import AppScreen from './app-screen.svelte';
	import { FEATURES, LANDING_NUMBERS, PLANS, STEPS } from './data.js';

	let { class: className }: { class: string } = $props();

	const shape = useShape();
	const semibold = fontWeights.semibold;
	const bold = fontWeights.bold;
</script>

<div class="flex flex-col">
	<header class="flex items-center justify-between px-6 py-5 text-site-caption sm:px-10">
		<span class="text-site-body text-foreground" style:font-variation-settings={bold}>
			Tidepool
		</span>
		<span class="flex gap-5 text-muted-foreground">
			<span class="hidden sm:inline">Product</span>
			<span class="hidden sm:inline">Pricing</span>
			<span class="text-foreground">Sign in</span>
		</span>
	</header>

	<div class={cn('flex flex-col gap-28 px-6 pb-28 sm:px-10', className)}>
		<section class="flex flex-col items-center gap-3 pt-16 text-center">
			<span class="text-site-caption text-muted-foreground">
				The shared inbox for support teams
			</span>
			<h3
				class="max-w-lg text-[36px] leading-[40px] text-foreground sm:text-[48px] sm:leading-[52px]"
				style:font-variation-settings={bold}
			>
				Every email, answered once.
			</h3>
			<p class="max-w-sm text-balance text-site-subtitle text-muted-foreground">
				Claim a thread, reply together, and see who is waiting on you.
			</p>
			<div class="flex gap-2 pt-1">
				<Button tabindex={-1}>Start free</Button>
				<Button variant="secondary" tabindex={-1}>Book a demo</Button>
			</div>
			<!-- The product shot is on screen at first paint, so it belongs to
			     the hero: it plays on load with the copy instead of waiting
			     half revealed for a scroll. -->
			<div
				aria-hidden="true"
				class={cn(
					'pointer-events-none mt-9 w-[calc(100%+24px)] overflow-hidden border border-border bg-background select-none sm:w-[calc(100%+48px)]',
					shape.container,
				)}
			>
				<AppScreen />
			</div>
		</section>

		<section class="grid gap-8 sm:grid-cols-3">
			{#each FEATURES as f (f.title)}
				<div class="flex flex-col gap-1.5">
					<span class="text-site-body text-foreground" style:font-variation-settings={semibold}>
						{f.title}
					</span>
					<span class="text-site-body text-muted-foreground">
						{f.body}
					</span>
				</div>
			{/each}
		</section>

		<section class="grid grid-cols-3 gap-6 border-y border-border py-10 text-center">
			{#each LANDING_NUMBERS as n (n.label)}
				<div class="flex flex-col gap-1">
					<span
						class="text-[32px] leading-[38px] text-foreground tabular-nums"
						style:font-variation-settings={bold}
					>
						{n.value}
					</span>
					<span class="text-site-caption text-muted-foreground">
						{n.label}
					</span>
				</div>
			{/each}
		</section>

		<section class="flex flex-col items-center gap-4 text-center">
			<p
				class="max-w-lg text-[24px] leading-[32px] text-foreground"
				style:font-variation-settings={semibold}
			>
				&ldquo;First reply went from 6 hours to 40 minutes. Nobody answers the same customer
				twice.&rdquo;
			</p>
			<span class="text-site-caption text-muted-foreground">
				Ana Lima, Head of Support, Northwind
			</span>
		</section>

		<section class="flex flex-col gap-6">
			<h4 class="text-[22px] leading-[28px] text-foreground" style:font-variation-settings={bold}>
				Live in an afternoon
			</h4>
			<ol class="grid gap-6 sm:grid-cols-3">
				{#each STEPS as step, n (step.title)}
					<li class="flex flex-col gap-1.5">
						<span class="text-site-caption text-muted-foreground tabular-nums">
							{n + 1}
						</span>
						<span class="text-site-body text-foreground" style:font-variation-settings={semibold}>
							{step.title}
						</span>
						<span class="text-site-body text-muted-foreground">
							{step.body}
						</span>
					</li>
				{/each}
			</ol>
		</section>

		<section class="flex flex-col items-center gap-6">
			<h4 class="text-[22px] leading-[28px] text-foreground" style:font-variation-settings={bold}>
				Simple pricing
			</h4>
			<div class="grid w-full gap-3 sm:grid-cols-2">
				{#each PLANS as plan (plan.name)}
					<div class={cn('flex flex-col gap-4 bg-muted p-6', shape.container)}>
						<div class="flex flex-col gap-1">
							<span class="text-site-body text-foreground" style:font-variation-settings={semibold}>
								{plan.name}
							</span>
							<span class="text-site-caption text-muted-foreground">
								{plan.note}
							</span>
						</div>
						<span
							class="text-[32px] leading-[38px] text-foreground tabular-nums"
							style:font-variation-settings={bold}
						>
							{plan.price}
						</span>
						<ul class="flex flex-col gap-1.5 text-site-caption text-muted-foreground">
							{#each plan.perks as perk (perk)}
								<li>{perk}</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>

		<section class="flex flex-col items-center gap-5 text-center">
			<h4 class="text-[28px] leading-[34px] text-foreground" style:font-variation-settings={bold}>
				Answer once.
			</h4>
			<Button tabindex={-1}>Start free</Button>
		</section>
	</div>

	<footer
		class="flex justify-between border-t border-border px-6 py-5 text-site-caption text-muted-foreground sm:px-10"
	>
		<span>© Tidepool</span>
		<span class="flex gap-5">
			<span>Privacy</span>
			<span>Terms</span>
		</span>
	</footer>
</div>
