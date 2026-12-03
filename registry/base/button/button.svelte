<!-- Ported from mickadesign/fluid-functionalism registry/base/button.tsx @ 6c7bfa59 (Button) -->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import { Button as ButtonPrimitive } from '@mattpilott/base-ui-svelte/button';
	import { cn } from '#lib/utils.js';
	import { omit } from '#lib/omit.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { KeyCaps, ariaKeyShortcuts } from '#lib/key-cap/index.js';
	import {
		activeBgVariants,
		bgVariants,
		buttonVariants,
		legacySizeAliases,
		loadingBgVariants,
		type ButtonProps,
		type ButtonSizeCanonical,
	} from './button.js';

	let {
		class: className,
		variant,
		size,
		render,
		loading = false,
		leadingIcon: LeadingIcon,
		trailingIcon: TrailingIcon,
		shortcut,
		active = false,
		disabled,
		children,
		style,
		ref = $bindable(null),
		...rest
	}: ButtonProps = $props();

	// nativeButton is accepted for Base UI parity and ignored (see its doc).
	// Svelte: `buttonProps`, because a variable named `props` would make `$props` its store.
	const buttonProps = $derived(omit(rest, ['nativeButton']));

	// `render`: the given element is the root while the button's internal
	// structure (bg layer, content wrapper, spinner, icons) goes inside it. It
	// is drawn directly instead of through ButtonPrimitive: Base UI would bolt
	// button semantics (role="button", Space activation) onto e.g. a link,
	// where plain-link output is wanted.
	// Svelte: upstream's `asChild` (and a `render` element's own children) have no Svelte form,
	// because a component cannot read or clone its children. The label is always `children`.

	// Resolve the size: explicit prop (legacy aliases mapped onto the
	// canonical ladder) > surrounding SizeProvider > default.
	const contextSize = $derived.by(useSizeVariant());
	const resolvedSize: ButtonSizeCanonical = $derived(
		size
			? (legacySizeAliases[size] ?? (size as ButtonSizeCanonical))
			: contextSize === 'compact'
				? 'compact'
				: 'default',
	);
	const isIconOnly = $derived(resolvedSize === 'icon' || resolvedSize === 'icon-compact');
	const isCompact = $derived(resolvedSize === 'compact' || resolvedSize === 'icon-compact');
	const iconSize = $derived(isCompact ? 14 : 16);
	const hasShortcut = $derived(!isIconOnly && shortcut != null && shortcut.length > 0);
	const shape = useShape();
	// The trigger of an open popup holds the pressed look: the pointer has
	// left it for the popup, so :hover and :active can't. A dialog is not
	// such a popup: it covers its trigger rather than hanging from it.
	const expanded = $derived(buttonProps['aria-expanded']);
	const haspopup = $derived(buttonProps['aria-haspopup']);
	const held = $derived(
		active ||
			(!!haspopup &&
				haspopup !== 'dialog' &&
				(expanded === true || (expanded as unknown) === 'true')),
	);
	const bgClass = $derived(
		held
			? activeBgVariants[variant ?? 'primary']
			: loading
				? loadingBgVariants[variant ?? 'primary']
				: bgVariants[variant ?? 'primary'],
	);

	const rootClassName = $derived(
		cn(
			buttonVariants({
				variant,
				size: resolvedSize,
				iconLeft: !isIconOnly && !!LeadingIcon,
				// Key caps at the end take a trailing icon's tighter padding.
				iconRight: !isIconOnly && (!!TrailingIcon || hasShortcut),
			}),
			shape.button,
			className,
		),
	);

	// Svelte: `ref` reaches the element through an attachment, which ButtonPrimitive and a
	// `render` snippet's spread both pass on to their element.
	const refKey = createAttachmentKey();
	function attachRef(node: Element) {
		ref = node as HTMLElement;
		return () => {
			if (ref === node) ref = null;
		};
	}
</script>

{#snippet shortcutCaps()}
	<!-- The caps sit on the button's own fill: light on a primary button,
	     the usual tint on the others. Hidden from assistive tech, so the
	     button's name stays its label: the shortcut reaches it as
	     aria-keyshortcuts instead. -->
	{#if hasShortcut}
		<KeyCaps
			aria-hidden="true"
			keys={shortcut!}
			tone={(variant ?? 'primary') === 'primary' ? 'inverted' : 'default'}
		/>
	{/if}
{/snippet}

{#snippet internals()}
	<span
		aria-hidden="true"
		class={cn(
			'absolute inset-px rounded-[inherit] transition-[box-shadow,background-color] [transition-duration:180ms,80ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1),ease] group-active:[transition-duration:80ms,80ms]',
			bgClass,
		)}
	></span>
	<span class="relative inline-flex items-center justify-center gap-[inherit]">
		{#if loading}
			<span class="flex items-center justify-center gap-[inherit] opacity-0">
				{#if LeadingIcon && !isIconOnly}
					<LeadingIcon size={iconSize} strokeWidth={2} />
				{/if}
				{@render children?.()}
				{#if TrailingIcon && !isIconOnly}
					<TrailingIcon size={iconSize} strokeWidth={2} />
				{/if}
				{@render shortcutCaps()}
			</span>
			<span class="absolute inset-0 flex items-center justify-center">
				<!-- Two arcs on one eased lap per second: they stretch while
				     turning fast and shrink back into 2 dots as they settle.
				     The offset moves half the growth so both ends move. The
				     dashes sit at 25% and 75% of the path so neither crosses
				     its start: a dash split there gets 2 extra caps and draws
				     1.5px too long. rotate(-90) puts the dots back at 3 and
				     9 o'clock. The 0.01 dash (not 0) keeps Safari drawing
				     the round caps as dots. -->
				<svg width={iconSize} height={iconSize} viewBox="0 0 16 16" fill="none">
					<g
						class="origin-center [transform-box:fill-box] animate-[spinner-turn_1s_cubic-bezier(0.65,0,0.35,1)_infinite] motion-reduce:[animation-duration:2s]"
					>
						<circle
							cx="8"
							cy="8"
							r="6.25"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
							pathLength="100"
							transform="rotate(-90 8 8)"
							class="animate-[spinner-breathe_1s_cubic-bezier(0.65,0,0.35,1)_infinite] motion-reduce:[animation-duration:2s]"
						/>
					</g>
				</svg>
			</span>
		{:else if isIconOnly}
			<span
				class="[&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 group-hover:[&_svg]:stroke-[2]"
			>
				{@render children?.()}
			</span>
		{:else}
			{#if LeadingIcon}
				<LeadingIcon
					size={iconSize}
					strokeWidth={1.5}
					class="transition-[stroke-width] duration-80 group-hover:stroke-[2]"
				/>
			{/if}
			<!-- text-box only applies to block containers, so the trim lives
			     on the label span (a blockified flex item), not the flex root.
			     The button's height is fixed (h-*), so this doesn't change
			     layout — it just centers the cap-to-baseline box optically. -->
			<span class="[text-box:trim-both_cap_alphabetic]">{@render children?.()}</span>
			{#if TrailingIcon}
				<TrailingIcon
					size={iconSize}
					strokeWidth={1.5}
					class="transition-[stroke-width] duration-80 group-hover:stroke-[2]"
				/>
			{/if}
			{@render shortcutCaps()}
		{/if}
	</span>
{/snippet}

{#if typeof render === 'function'}
	{@render render({
		...buttonProps,
		class: rootClassName,
		style,
		[refKey]: attachRef,
		children: internals,
	})}
{:else if render}
	<svelte:element this={render} {...buttonProps} class={rootClassName} {style} {@attach attachRef}>
		{@render internals()}
	</svelte:element>
{:else}
	<ButtonPrimitive
		class={rootClassName}
		disabled={disabled || loading}
		aria-busy={loading || undefined}
		aria-keyshortcuts={hasShortcut ? ariaKeyShortcuts(shortcut!) : undefined}
		{style}
		{...buttonProps as Record<string, unknown>}
		{@attach attachRef}
	>
		{@render internals()}
	</ButtonPrimitive>
{/if}
