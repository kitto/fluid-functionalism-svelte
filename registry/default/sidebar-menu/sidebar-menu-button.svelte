<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ d26eb157 (SidebarMenuButton) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { SlotElement } from '#lib/components/ui/sidebar-core/index.js';
	import MenuRowLabel from './menu-row-label.svelte';
	import {
		gutterStyle,
		sidebarMenuButtonVariants,
		useMenuItemContext,
		useMenuScopeContext,
		type SidebarMenuButtonProps,
	} from './sidebar-menu.svelte.js';

	let {
		isActive = false,
		size = 'default',
		variant,
		icon: Icon,
		status,
		dot,
		render,
		label,
		class: className,
		children,
		style,
		ref = $bindable(null),
		...props
	}: SidebarMenuButtonProps = $props();

	const scope = useMenuScopeContext();
	const item = useMenuItemContext();
	const shape = useShape();
	const sizeClasses = useSize();

	// status="active" implies the row-active treatment; an explicit dot
	// overrides the status-derived one.
	const effectiveActive = $derived(isActive || status === 'active');

	$effect(() => {
		item?.setActive(effectiveActive);
		return () => item?.setActive(false);
	});

	function attachRef(node: HTMLElement) {
		ref = node;
		item?.setButtonEl(node);
		return () => {
			item?.setButtonEl(null);
			if (ref === node) ref = null;
		};
	}

	const resolvedDot = $derived(
		dot ?? (status ? (status === 'idle' ? 'ring' : 'filled') : undefined),
	);
	const lit = $derived(effectiveActive || (item?.isHovered ?? false));
	const heightClass = $derived(
		size === 'sm'
			? 'h-7'
			: size === 'lg'
				? 'h-12'
				: sizeClasses.variant === 'compact'
					? 'h-7'
					: 'h-8',
	);
	const textClass = $derived(size === 'sm' ? typeClass('body', 'compact') : sizeClasses.text);

	// Roving tabindex: the active rows' buttons are the menu's tab stops; with
	// no active row, the menu's first row keeps it keyboard-reachable.
	const row = $derived(item?.rowEl ?? null);
	const tabIdx = $derived(
		effectiveActive
			? 0
			: scope?.hasActive
				? -1
				: row !== null && row === scope?.firstRowEl
					? 0
					: -1,
	);
</script>

{#snippet inner()}
	{#if Icon}
		<Icon
			size={sizeClasses.icon}
			strokeWidth={lit ? 2 : 1.5}
			class={cn(
				'shrink-0 transition-[color,stroke-width] duration-80',
				lit ? 'text-foreground' : 'text-muted-foreground',
			)}
		/>
	{/if}
	{#if !Icon && resolvedDot}
		<span
			class="flex shrink-0 items-center justify-center"
			style:width={`${sizeClasses.icon}px`}
			style:height={`${sizeClasses.icon}px`}
		>
			<span
				class={cn(
					'size-2 rounded-full transition-colors duration-80',
					resolvedDot === 'filled'
						? lit
							? 'bg-foreground/60'
							: 'bg-muted-foreground/50'
						: lit
							? 'border border-foreground/60'
							: 'border border-muted-foreground/50',
				)}
			></span>
		</span>
	{/if}
	<MenuRowLabel {label} content={children} {lit} emphasized={effectiveActive} {textClass} />
	{#if status === 'unread'}<span class="sr-only">, unread</span>{/if}
{/snippet}

<SlotElement
	{render}
	defaultTag="button"
	elementRef={attachRef}
	props={{
		type: render ? undefined : 'button',
		'data-sidebar': 'menu-button',
		'data-size': size,
		'data-action-open': item?.actionOpen ? '' : undefined,
		'data-active': effectiveActive ? 'true' : undefined,
		'data-status': status,
		'aria-current': effectiveActive ? 'page' : undefined,
		tabindex: tabIdx,
		class: cn(sidebarMenuButtonVariants({ variant }), heightClass, shape.item, className),
		...props,
		style: gutterStyle(item, style),
	}}
	children={inner}
/>
