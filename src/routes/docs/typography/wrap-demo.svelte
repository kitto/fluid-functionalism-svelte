<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 6c7bfa59 (BalanceDemo, PrettyDemo) -->
<script lang="ts" module>
	// Measured at 214px: wrap sets the headline 4 words over 2 (199px, then
	// 97px), balance 3 over 3 with the first line the longer (171px, 126px).
	// Wrap leaves the paragraph's last word alone ("cursor."), and pretty
	// brings "your" down to join it, with room either side to spare for font
	// rendering.
	const HEADLINE = 'Give every component the same motion';
	const PARAGRAPH =
		'Hover glides from item to item instead of blinking, so the highlight always sits under your cursor.';
	const SAMPLE = 'w-[214px] max-w-full';
</script>

<script lang="ts">
	// Svelte: one component for both demos; `kind` picks the headline (balance)
	// or the paragraph (pretty).
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { typeClass } from '#lib/type-scale.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import Specimen from './specimen.svelte';

	let { kind }: { kind: 'balance' | 'pretty' } = $props();
</script>

{#snippet sample(wrap: string)}
	{#if kind === 'balance'}
		<p
			class={cn(typeClass('title'), SAMPLE, 'text-foreground', wrap)}
			style:font-variation-settings={fontWeights.semibold}
		>
			{HEADLINE}
		</p>
	{:else}
		<p class={cn(typeClass('body'), SAMPLE, 'text-muted-foreground', wrap)}>{PARAGRAPH}</p>
	{/if}
{/snippet}

{#snippet badCaption()}
	<code>wrap</code>
	{kind === 'balance' ? 'leaves a short last line' : 'leaves one word alone'}
{/snippet}

{#snippet goodCaption()}
	{#if kind === 'balance'}
		<code>balance</code> evens the lines
	{:else}
		<code>pretty</code> brings a word down to join it
	{/if}
{/snippet}

<ComponentPreview hideHeader>
	<div class="grid w-full max-w-xl gap-5 sm:grid-cols-2">
		<Specimen good={false} class="px-4 py-5" caption={badCaption}>
			{@render sample('[text-wrap:wrap]')}
		</Specimen>
		<Specimen good class="px-4 py-5" caption={goodCaption}>
			{@render sample(kind === 'balance' ? '[text-wrap:balance]' : '[text-wrap:pretty]')}
		</Specimen>
	</div>
</ComponentPreview>
