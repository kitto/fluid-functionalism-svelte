<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ d26eb157 (BannerAction) -->
<script lang="ts">
	// ── BannerAction ─────────────────────────────────────────
	// The library Button at its compact 28px size, so it presses like every
	// other button and a one-line banner doesn't grow. Primary is ink on any
	// status; secondary's see-through tint darkens (or, in dark mode, lightens)
	// whatever fill the banner has. Ghost text steps up from muted to 70%
	// foreground, which holds 4.5:1 on every banner fill.
	// Svelte: the link form is the Button's `render="a"` (no `asChild`; see DIVERGENCES.md,
	// button-base).
	import { cn } from '#lib/utils.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { BANNER_ACTION_ORDER, type BannerActionProps } from './banner.svelte.js';

	let {
		variant = 'secondary',
		href,
		external = false,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: BannerActionProps = $props();

	const classes = $derived(
		cn(BANNER_ACTION_ORDER[variant], variant === 'ghost' && 'text-foreground', className),
	);
</script>

{#if href}
	<Button
		bind:ref
		render="a"
		{href}
		target={external ? '_blank' : undefined}
		rel={external ? 'noopener noreferrer' : undefined}
		{variant}
		size="compact"
		data-slot="banner-action"
		class={classes}
		{...props}
	>
		{@render children?.()}
	</Button>
{:else}
	<Button
		bind:ref
		type="button"
		{variant}
		size="compact"
		data-slot="banner-action"
		class={classes}
		{...props}
	>
		{@render children?.()}
	</Button>
{/if}
