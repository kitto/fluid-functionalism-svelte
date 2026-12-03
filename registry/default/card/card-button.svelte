<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 6c7bfa59 (CardButton) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { CARD_BUTTON_VARIANTS, type CardButtonProps } from './card.svelte.js';

	let {
		children,
		onclick,
		href,
		variant = 'ghost',
		icon: Icon,
		iconPosition,
		external = false,
		disabled = false,
	}: CardButtonProps = $props();

	const shape = useShape();
	const icons = useIcons();
	const ArrowRight = $derived(icons['arrow-right']);
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const position = $derived(iconPosition ?? (external ? 'end' : 'start'));

	const classes = $derived(
		cn(
			'group/action relative z-30 inline-flex items-center justify-center gap-1.5 h-7 px-2.5 cursor-pointer outline-none',
			typeClass('caption', compact ? 'compact' : 'default'),
			'transition-colors duration-80',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			'disabled:opacity-50 disabled:pointer-events-none',
			shape.button,
			CARD_BUTTON_VARIANTS[variant],
		),
	);
</script>

{#snippet glyph()}
	{#if Icon}
		<Icon
			size={compact ? 12 : 14}
			strokeWidth={1.5}
			class="shrink-0 transition-[stroke-width] duration-80 group-hover/action:stroke-[2]"
		/>
	{/if}
{/snippet}

{#snippet inner()}
	{#if position === 'start'}{@render glyph()}{/if}
	<span class="[text-box:trim-both_cap_alphabetic]">{@render children()}</span>
	{#if position === 'end'}{@render glyph()}{/if}
	{#if external}
		<ArrowRight
			size={13}
			strokeWidth={1.5}
			class="shrink-0 -rotate-45 transition-[stroke-width] duration-80 group-hover/action:stroke-[2]"
		/>
	{/if}
{/snippet}

{#if href}
	<a
		{href}
		{onclick}
		target={external ? '_blank' : undefined}
		rel={external ? 'noopener noreferrer' : undefined}
		class={classes}
		style:font-variation-settings={fontWeights.normal}
	>
		{@render inner()}
	</a>
{:else}
	<button
		type="button"
		{onclick}
		{disabled}
		class={classes}
		style:font-variation-settings={fontWeights.normal}
	>
		{@render inner()}
	</button>
{/if}
