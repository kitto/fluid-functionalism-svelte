<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (Card) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import CardImageElement from './card-image-element.svelte';
	import {
		isInsideCard,
		setCardContext,
		useCardGroupContext,
		type CardImageEntry,
		type CardProps,
	} from './card.svelte.js';

	let {
		onclick,
		href,
		external,
		label,
		selected = false,
		disabled = false,
		dismissible = false,
		dismissOnHover = true,
		onDismiss,
		size,
		image,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CardProps = $props();

	const shape = useShape();
	// Resolve against the explicit prop first so this card's own padding and
	// gaps agree with the SizeProvider it renders for its children.
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const group = useCardGroupContext();
	const icons = useIcons();
	const XIcon = $derived(icons.x);

	// Svelte: the group numbers its cards (upstream injects `index` with cloneElement).
	const nested = isInsideCard();
	const slot = untrack(() => (nested ? undefined : group?.claim(() => selected)));
	// Svelte: upstream numbers only the group's direct children, so a card inside a wrapper
	// element gives its slot back once it can see its parent.
	let direct = $state(true);
	const index = $derived(slot && direct ? group!.indexOf(slot) : undefined);
	$effect(() => {
		if (!slot) return;
		const parent = group!.element;
		if (ref && parent && ref.parentElement !== parent) {
			if (direct)
				untrack(() => {
					group!.release(slot);
					group!.sort();
				});
			direct = false;
			return;
		}
		slot.element = ref;
		untrack(() => group!.sort());
	});
	$effect(() => () => {
		if (slot && untrack(() => direct)) group!.release(slot);
	});

	const orientation = $derived(group?.orientation ?? 'card');
	const columns = $derived(group?.columns ?? 1);
	const count = $derived(group?.count ?? 1);
	const separated = $derived(group?.separated ?? true);
	const divided = $derived(group?.divided ?? false);
	const outlined = $derived(group?.outlined ?? false);
	const activeIndex = $derived(group?.activeIndex ?? null);
	const selectedIndex = $derived(group?.selectedIndex ?? -1);

	// Depend on the stable registerItem callback, not the whole group context —
	// the context object's identity changes on every hover/selection frame,
	// which would otherwise re-register every card each frame.
	// Only a card that can be clicked joins the highlight: a highlight on an
	// informational card would promise a click that has nowhere to land.
	useRegisterFluidHoverItem(
		() => (href || onclick ? group?.registerItem : undefined),
		() => index,
		() => ref,
	);

	// Divider geometry: draw a hairline toward the neighbour below / to the
	// right, but drop it next to the active OR selected card so the highlight
	// and selection fill read clean (the same trick Table uses on row borders).
	const col = $derived(index !== undefined ? index % columns : 0);
	const hasBelow = $derived(index !== undefined && index + columns < count);
	const hasRight = $derived(index !== undefined && col < columns - 1 && index + 1 < count);
	const self = $derived(index ?? -1);
	const touchesBelow = (i: number) => i === self || i === self + columns;
	const touchesRight = (i: number) => i === self || i === self + 1;
	const showBottom = $derived(
		divided && hasBelow && !(touchesBelow(activeIndex ?? -1) || touchesBelow(selectedIndex)),
	);
	const showRight = $derived(
		divided && hasRight && !(touchesRight(activeIndex ?? -1) || touchesRight(selectedIndex)),
	);

	const isInline = $derived(orientation === 'inline');
	// An inline card with a full-bleed image reflows so its actions stack under
	// the text (see the body wrapper below + CardHeader/CardFooter).
	// Svelte: a CardImage announces itself through the card's context, for upstream's scan
	// of the children by type or displayName.
	let images = $state.raw<(() => CardImageEntry)[]>([]);
	// Svelte: the `image` prop is known before the card renders, so it lays out right in
	// server-rendered HTML too (DIVERGENCES.md).
	const hasImage = $derived(!!image || images.length > 0);
	const leadingImage = $derived(image ?? images[0]?.());
	const inlineImage = $derived(isInline && hasImage);
	// An inline card that opens with a media tile insets it from the left by
	// what the row leaves above and below it at its minimum height: (60 − 32)
	// / 2 = 14px, 1px less inside a frame, whose border the height includes.
	// Text-led rows keep the wider text inset.
	// Svelte: the card's own markup can't see its first child before it renders, so a `has-`
	// variant finds a leading CardMedia in CSS and server-rendered HTML lays out right too.
	// cn() can't merge a variant with the caller's plain padding as it merges upstream's
	// plain pl-*, so a `p-`, `px-` or `pl-` in `class` drops the inset here, as there.
	const framed = $derived(!!group && separated && outlined);
	const leadsWithMedia = $derived(
		isInline &&
			!/(^|\s)!?(p|px|pl)-/.test(cn(className)) &&
			(framed
				? 'has-[>div>[data-slot=card-media]:first-child]:pl-[13px]'
				: 'has-[>div>[data-slot=card-media]:first-child]:pl-3.5'),
	);
	const clickable = $derived(!!href || !!onclick);
	// Title weight follows the persistent selected state only — fluid hover
	// previews via the highlight fill, not by bolding the label.
	const emphasized = $derived(selected);
	const hovers = $derived(clickable && !disabled && (group ? group.fluidHover : true));

	// A standalone card (no group) is its own tile — always rounded + clipped.
	// Inside a group, a separated tile carries its own rounding + clip only when
	// it draws a visible frame; a borderless separated tile has no surface to
	// hug, so it stays unclipped and its media reads as a plain square, and a
	// card in a continuous block leans on the shared group frame for both.
	const tileShape = $derived(
		!group
			? cn(shape.container, 'overflow-hidden')
			: separated && outlined
				? cn(shape.container, 'overflow-hidden border border-border/60')
				: '',
	);

	setCardContext({
		get emphasized() {
			return emphasized;
		},
		get orientation() {
			return orientation;
		},
		get clickable() {
			return clickable;
		},
		get hasImage() {
			return hasImage;
		},
		get hovers() {
			return hovers;
		},
		addImage: (entry) => {
			images = [...images, entry];
			return () => {
				images = images.filter((e) => e !== entry);
			};
		},
	});
</script>

{#snippet card()}
	<div
		bind:this={ref}
		data-slot="card"
		data-fluid-hover-index={index}
		data-selected={selected || undefined}
		data-orientation={orientation}
		aria-disabled={disabled || undefined}
		class={cn(
			'group/card relative z-10 min-w-0 min-h-[60px]',
			inlineImage
				? // Image on the left; the text + actions ride in a centred
					// column beside it (see the wrapper in the body below).
					cn('flex flex-row items-center', compact ? 'gap-2.5' : 'gap-3')
				: isInline
					? cn(
							'flex flex-row items-center',
							compact ? 'gap-2.5' : 'gap-3',
							compact ? 'pl-3' : 'pl-4',
							leadsWithMedia,
						)
					: cn('flex flex-col', compact ? 'pb-3' : 'pb-4'),
			// Standalone (no group) cards can't lean on the group highlight, so
			// they carry their own hover tint when interactive.
			!group && clickable && !disabled && 'transition-colors duration-80 hover:bg-hover',
			// Inline rows are single-line, so the corner dismiss would sit on
			// the title's tail: the header yields right padding whenever the
			// control is present — only while it's revealed in the on-hover
			// case, so the resting text keeps the full row (the group-header
			// gutter-swap pattern; instant, not transitioned).
			dismissible &&
				isInline &&
				(dismissOnHover
					? '[&:hover_[data-slot=card-header]]:pr-10 [&:focus-within_[data-slot=card-header]]:pr-10'
					: '[&_[data-slot=card-header]]:pr-10'),
			tileShape,
			disabled && 'opacity-50 pointer-events-none',
			className,
		)}
		{...props}
	>
		<!-- Persistent selected fill + dividers sit behind the static content
		     (-z-10); the stretched overlay (z-20) sits above content so the
		     whole card is clickable, and actions/dismiss (z-30) rise above the
		     overlay to stay independently interactive. -->
		{#if selected}
			<span
				aria-hidden="true"
				class={cn('absolute inset-0 -z-10 bg-active pointer-events-none', shape.container)}
			></span>
		{/if}

		<!-- Dividers between borderless neighbours. Where both hairlines meet,
		     the vertical one stops 1px short so the horizontal hairline owns
		     the crossing pixel — two 60% lines would otherwise stack there and
		     read brighter than the rest of the grid. -->
		{#if showBottom}
			<span
				aria-hidden="true"
				class="absolute inset-x-0 bottom-0 h-px bg-border/60 pointer-events-none -z-10"
			></span>
		{/if}
		{#if showRight}
			<span
				aria-hidden="true"
				class={cn(
					'absolute top-0 right-0 w-px bg-border/60 pointer-events-none -z-10',
					showBottom ? 'bottom-px' : 'bottom-0',
				)}
			></span>
		{/if}

		<!-- Stretched overlay makes the whole card the click target while keeping
		     action buttons (higher z) independently clickable — the accessible
		     alternative to nesting interactive elements inside a button/anchor. A
		     disabled card drops the overlay entirely so it can't be tabbed to or
		     activated by keyboard (pointer-events-none only blocks the mouse). -->
		{#if clickable && !disabled}
			{#if href}
				<a
					{href}
					{onclick}
					target={external ? '_blank' : undefined}
					rel={external ? 'noopener noreferrer' : undefined}
					aria-label={label}
					class="absolute inset-0 z-20 outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[color:var(--focus-ring,#6B97FF)] rounded-[inherit]"
				></a>
			{:else}
				<button
					type="button"
					{onclick}
					aria-label={label}
					aria-pressed={selected || undefined}
					class="absolute inset-0 z-20 outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[color:var(--focus-ring,#6B97FF)] rounded-[inherit]"
				></button>
			{/if}
		{/if}

		<!-- Inline image cards wrap their non-image parts in a centred column so the
		     title, description, and actions hug together and sit vertically centred
		     against the image instead of stretching to its full height. -->
		<!-- Svelte: the card draws the image itself, ahead of the column, and the CardImage
		     inside draws nothing. Without an inline image the column is `contents`, so the
		     parts lay out as the card's own children and never re-mount when it switches. -->
		{#if inlineImage && leadingImage}
			<CardImageElement {...leadingImage} orientation="inline" />
		{:else if image}
			<CardImageElement {...image} {orientation} />
		{/if}
		<div
			class={inlineImage
				? cn(
						'flex min-w-0 flex-1 flex-col justify-center gap-2',
						compact ? 'py-2.5 pr-3' : 'py-3.5 pr-4',
					)
				: 'contents'}
		>
			{@render children?.()}
		</div>

		<!-- Dismiss control sits above the stretched overlay. -->
		{#if dismissible}
			<button
				type="button"
				onclick={onDismiss}
				aria-label="Dismiss"
				class={cn(
					'absolute right-2 top-2 z-30 flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer outline-none transition-colors duration-80 focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
					// Over media the control needs its own ground, or the icon
					// reads against whatever the image happens to be. Elsewhere
					// the usual hover fill is enough. The chip takes the button
					// radius either way.
					hasImage ? 'bg-card/70 backdrop-blur-sm hover:bg-card' : 'hover:bg-hover',
					// Revealed on hover / focus. focus-visible covers the keyboard
					// path, since the control is the only way to dismiss.
					// pointer-events gates alongside opacity: an invisible
					// control must not swallow taps meant for the card (touch has
					// no hover to reveal it). Keyboard focus still reaches it —
					// pointer-events never blocks tabbing.
					dismissOnHover &&
						'pointer-events-none opacity-0 transition-opacity duration-80 group-hover/card:pointer-events-auto group-hover/card:opacity-100 group-focus-within/card:pointer-events-auto group-focus-within/card:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100',
					shape.button,
				)}
			>
				<XIcon size={compact ? 13 : 15} strokeWidth={1.5} />
			</button>
		{/if}
	</div>
{/snippet}

<!-- A size prop pins the card (and everything ladder-aware inside it) to one
     ladder step; the parts read the context. -->
{#if size}
	<SizeProvider {size}>{@render card()}</SizeProvider>
{:else}
	{@render card()}
{/if}
