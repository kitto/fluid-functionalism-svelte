<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ d26eb157 (Banner) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import BannerMotion from './banner-motion.svelte';
	import StatusGlyph from './status-glyph.svelte';
	import {
		TONE,
		bannerMotion,
		fillFor,
		setBannerContext,
		type BannerProps,
	} from './banner.svelte.js';

	let {
		status = 'default',
		contrast = 'low',
		variant = 'inline',
		icon: Icon,
		dismissible = false,
		onDismiss,
		dismissLabel = 'Dismiss',
		open: openProp,
		size,
		motion: motionConfig = bannerMotion,
		role,
		class: className,
		style,
		children,
		ref = $bindable(null),
		...props
	}: BannerProps = $props();

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const InfoIcon = $derived(icons.info);
	const reduceMotion = $derived.by(useReducedMotion());
	const fixed = $derived(variant === 'fixed');

	let openState = $state(true);
	const open = $derived(openProp ?? openState);

	function handleDismiss() {
		onDismiss?.();
		if (openProp === undefined) openState = false;
	}

	const iconSize = $derived(compact ? 16 : 20);
	// A custom icon, or the neutral default's info icon, comes from the icon
	// set as an outline at its usual 1.5 stroke; the colored statuses get
	// their filled glyph.
	const OutlineIcon = $derived(Icon ?? (status === 'default' ? InfoIcon : undefined));
	// Read from the children rather than a `:has()` rule: a group-has
	// selector made Chrome restyle the whole page on every DOM insertion
	// anywhere (each menu opening, about 25ms on a long page).
	// Svelte: each BannerDescription registers itself as it starts (see banner.svelte.ts).
	let descriptions = $state(0);
	setBannerContext({
		registerDescription: () => {
			untrack(() => (descriptions += 1));
			return () => untrack(() => (descriptions -= 1));
		},
	});
	const described = $derived(descriptions > 0);

	// Svelte: upstream merges a style object; here the banner's own declarations lead the string
	// and the caller's `style` follows, so it wins the same way.
	const bannerStyle = $derived(
		[
			`--banner-tone: ${TONE[status]}`,
			`--banner-fill: ${fillFor(status, contrast)}`,
			// A fixed bar stays opaque over the page scrolling under it;
			// inline, the fill blends with the surface below.
			fixed ? 'background-color: var(--background)' : '',
			'background-image: linear-gradient(var(--banner-fill), var(--banner-fill))',
			style ?? '',
		]
			.filter(Boolean)
			.join('; '),
	);
</script>

{#snippet body()}
	<!-- Errors and warnings interrupt a screen reader; the rest wait their
	     turn. -->
	<div
		bind:this={ref}
		role={role ?? (status === 'error' || status === 'warning' ? 'alert' : 'status')}
		data-slot="banner"
		data-status={status}
		data-contrast={contrast}
		data-variant={variant}
		data-described={described ? '' : undefined}
		class={cn(
			'group/banner @container/banner relative grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center text-foreground',
			// With a description the icon and ✕ hold to the title line instead
			// of centring on the whole block.
			'data-described:items-start',
			// Even inset on all 4 sides: 16px, 12px compact.
			compact ? 'p-3' : 'p-4',
			// A fixed bar runs edge to edge: square corners, no frame.
			!fixed && shape.container,
			className,
		)}
		style={bannerStyle}
		{...props}
	>
		<!-- The glyph box is one title line tall, so it lines up with the
		     first line whether it centres or tops. -->
		<span
			aria-hidden="true"
			class={cn(
				'col-start-1 row-start-1 flex items-center justify-center text-[color:var(--banner-tone)]',
				compact ? 'mr-2.5 h-[18px]' : 'mr-3 h-5',
			)}
		>
			{#if OutlineIcon}
				<OutlineIcon size={iconSize} strokeWidth={1.5} />
			{:else if status !== 'default'}
				<StatusGlyph {status} size={iconSize} />
			{/if}
		</span>

		{@render children?.()}

		{#if dismissible}
			<button
				type="button"
				onclick={handleDismiss}
				aria-label={dismissLabel}
				class={cn(
					'col-start-4 row-start-1 flex size-7 cursor-pointer items-center justify-center text-muted-foreground outline-none transition-colors duration-80 hover:bg-hover hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
					// Pulled into the padding so the glyph, not the 28px box, sits
					// on the title line and the inset edge.
					compact ? '-my-[5px] -mr-1.5 ml-1.5' : '-my-1 -mr-1.5 ml-2',
					shape.button,
				)}
			>
				<XIcon size={compact ? 13 : 15} strokeWidth={1.5} />
			</button>
		{/if}
	</div>
{/snippet}

{#snippet banner()}
	<BannerMotion {open} {fixed} {reduceMotion} config={motionConfig}>
		{@render body()}
	</BannerMotion>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render banner()}</SizeProvider>
{:else}
	{@render banner()}
{/if}
