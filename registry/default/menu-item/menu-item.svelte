<!-- Ported from mickadesign/fluid-functionalism registry/default/menu-item.tsx @ 033f95e7 (MenuItem) -->
<script lang="ts">
	import { animate } from 'motion';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		useFluidHoverSelect,
		useRegisterFluidHoverItem,
	} from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useDropdown,
		type MenuItemElementProps,
		type MenuItemProps,
	} from './menu-item.svelte.js';

	let {
		icon: Icon,
		label,
		index,
		checked,
		onSelect,
		disabled,
		closeOnClick,
		leading,
		destructive = false,
		shortcut,
		class: className,
		onclick: onClick,
		ref = $bindable(null),
		...props
	}: MenuItemProps = $props();

	const shape = usePopupShape();
	let internalRef = $state<HTMLDivElement | null>(null);
	const dropdown = useDropdown();
	const isCheckbox = $derived(!!dropdown.multiple && typeof checked === 'boolean');

	useRegisterFluidHoverItem(
		() => dropdown.registerItem,
		() => index,
		() => internalRef,
	);

	const isActive = $derived(useFluidHoverSelect(dropdown.activeStore, (i) => i === index)());
	const sizeClasses = useSize();

	// Svelte: the row element reaches both refs through one attachment (React: mergeRef).
	const mergeRef = (node: HTMLDivElement) => {
		internalRef = node;
		ref = node;
		return () => {
			if (internalRef === node) internalRef = null;
			if (ref === node) ref = null;
		};
	};

	const handleActivate = $derived(
		disabled
			? undefined
			: (e: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) => {
					onClick?.(e);
					onSelect?.();
				},
	);

	const itemClassName = $derived(
		cn(
			// Fixed height (was py-2 around a 19.5px line box ≈ 35.5px) so the
			// text-box trim on the label doesn't shrink the row. shrink-0 because
			// menu popups are max-height flex columns — without it a long list
			// compresses rows to fit instead of scrolling.
			`relative z-10 flex ${sizeClasses.control} shrink-0 items-center ${sizeClasses.gap} ${shape.item} ${sizeClasses.itemPx} cursor-pointer outline-none`,
			disabled && 'opacity-50 pointer-events-none',
			className,
		),
	);

	// initial={false}: a row checked at mount shows the finished
	// check instead of drawing it, so default selections don't
	// animate on page load.
	let mounted = false;
	$effect(() => {
		mounted = true;
	});
	const drawCheck = () => (mounted ? { pathLength: 0 } : (false as const));
	// The check's exit undraws its path, as upstream's `motion.path` exit does.
	function undrawCheck(node: Element) {
		const path = node.querySelector('path');
		if (path) animate(path, { pathLength: 0 }, { duration: 0.04, ease: 'easeIn' });
		return { duration: 40 };
	}
	const checkMotion = (): MotionProps => ({
		initial: drawCheck(),
		animate: {
			pathLength: 1,
			transition: { duration: 0.08, ease: 'easeOut' },
		},
	});
</script>

{#snippet content()}
	{#if leading}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<span class="flex shrink-0 items-center" onclick={(e) => e.stopPropagation()}>
			{@render leading()}
		</span>
	{/if}
	{#if Icon}
		<span class="inline-grid shrink-0">
			<span class="col-start-1 row-start-1 invisible">
				<Icon size={sizeClasses.icon} strokeWidth={2} />
			</span>
			<Icon
				size={sizeClasses.icon}
				strokeWidth={isActive || checked ? 2 : 1.5}
				class={cn(
					'col-start-1 row-start-1 transition-[color,stroke-width] duration-80',
					destructive
						? isActive
							? 'text-destructive'
							: 'text-destructive/80'
						: isActive || checked
							? 'text-foreground'
							: 'text-muted-foreground',
				)}
			/>
		</span>
	{/if}
	<!-- Both stacked spans carry the text-box trim so the invisible bold
	     sizer and the visible label keep identical boxes. Both truncate:
	     the popup has a fixed width and the row a fixed height, so a long
	     label clips with an ellipsis instead of wrapping into the next
	     row. The padding pair extends the clip box past the trim so
	     ascenders and descenders aren't shaved. -->
	<span class={cn('inline-grid min-w-0 flex-1', sizeClasses.text)}>
		<span
			class="col-start-1 row-start-1 invisible truncate pt-[0.25em] -mt-[0.25em] pb-[0.25em] -mb-[0.25em] [text-box:trim-both_cap_alphabetic]"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{label}
		</span>
		<span
			class={cn(
				'col-start-1 row-start-1 truncate pt-[0.25em] -mt-[0.25em] pb-[0.25em] -mb-[0.25em] transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]',
				destructive
					? isActive
						? 'text-destructive'
						: 'text-destructive/80'
					: isActive || checked
						? 'text-foreground'
						: 'text-muted-foreground',
			)}
			style:font-variation-settings={checked ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
	</span>
	{#if checked}
		<svg
			width={sizeClasses.icon}
			height={sizeClasses.icon}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width={2}
			stroke-linecap="round"
			stroke-linejoin="round"
			class="text-foreground shrink-0"
			out:undrawCheck
		>
			<path d="M4 12L9 17L20 6" style={motionStyle(checkMotion)} {@attach motion(checkMotion)} />
		</svg>
	{/if}
	{#if shortcut && shortcut.length > 0}
		<KeyCaps keys={shortcut} aria-hidden="true" class="ml-auto" />
	{/if}
{/snippet}

<!-- Inside DropdownContent, the menu-item primitive (supplied by the
     surrounding DropdownContent through context) owns the role,
     aria-checked, tabIndex, roving highlight, typeahead, and Enter/Space/
     click activation. handleActivate rides on the primitive as onActivate,
     not on the div: that is the handler keyboard activation calls. The
     styled div carries the Fluid Functionalism visuals and the
     fluid-hover registration; MenuItem itself imports no primitive.
     Svelte: the primitive's props reach the div through `element`, merged with
     the row's own. mergeProps, the one import from the primitives, chains the
     handlers as Base UI's render does. -->
{#snippet element({ children: primitiveChildren, ...primitiveProps }: MenuItemElementProps)}
	<div
		{...mergeProps(primitiveProps, {
			'data-fluid-hover-index': index,
			'aria-label': label,
			class: itemClassName,
			...props,
		}) as HTMLAttributes<HTMLDivElement>}
		{@attach mergeRef}
	>
		{@render primitiveChildren?.()}
	</div>
{/snippet}

{#if dropdown.renderMenuItem}
	{@render dropdown.renderMenuItem({
		radio: !isCheckbox && typeof checked === 'boolean',
		checkbox: isCheckbox,
		checked,
		value: index,
		disabled,
		label,
		// Toggling one of several stays open; picking one of one closes.
		closeOnClick: closeOnClick ?? !dropdown.multiple,
		onActivate: handleActivate as ((e: MouseEvent) => void) | undefined,
		element,
		children: content,
	})}
{:else}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (the role is one of the menuitem roles) -->
	<div
		{@attach mergeRef}
		data-fluid-hover-index={index}
		tabindex={!disabled && index === (dropdown.checkedIndex ?? dropdown.checkedIndices?.[0] ?? 0)
			? 0
			: -1}
		role={isCheckbox
			? 'menuitemcheckbox'
			: typeof checked === 'boolean'
				? 'menuitemradio'
				: 'menuitem'}
		aria-checked={typeof checked === 'boolean' ? checked : undefined}
		aria-disabled={disabled || undefined}
		aria-label={label}
		onclick={handleActivate}
		onkeydown={(e) => {
			if (disabled) return;
			if (e.key === ' ' || e.key === 'Enter') {
				e.preventDefault();
				onSelect?.();
			}
		}}
		class={itemClassName}
		{...props}
	>
		{@render content()}
	</div>
{/if}
