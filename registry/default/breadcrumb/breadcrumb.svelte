<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 6c7bfa59 (Breadcrumb) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { TARGET_ATTR, setSeparatorContext, type BreadcrumbProps } from './breadcrumb.svelte.js';

	let {
		class: className,
		size,
		separator,
		children,
		onmousemove,
		onmouseenter,
		onmouseleave,
		onclick,
		ref = $bindable(null),
		...props
	}: BreadcrumbProps = $props();

	let navRef = $state<HTMLElement | null>(null);
	const shape = useShape();
	// Only the crumb under the pointer lights. Crumbs sit flush, so the
	// highlight glides along the trail without going dark between them.
	const hover = useFluidHover(
		() => navRef,
		() => ({ axis: 'xy', gapClick: false }),
	);
	setSeparatorContext(() => separator);

	// Targets register by DOM order after every change to the trail, and
	// only the slots whose element changed re-register, so a change that
	// moves nothing costs no measurement pass. A Dropdown's popup is
	// portalled out of the nav, so its rows never join this scope.
	// Svelte: upstream re-reads after every render; here a MutationObserver on the nav
	// stands for those renders.
	$effect(() => {
		const nav = navRef;
		if (!nav) return;
		let registered: HTMLElement[] = [];
		const sync = () => {
			const next = Array.from(nav.querySelectorAll<HTMLElement>(`[${TARGET_ATTR}]`));
			for (let i = next.length; i < registered.length; i++) hover.registerItem(i, null);
			next.forEach((element, i) => {
				if (registered[i] !== element) hover.registerItem(i, element);
			});
			registered = next;
		};
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(nav, { childList: true, subtree: true });
		return () => observer.disconnect();
	});

	const setRef = (node: HTMLElement) => {
		navRef = node;
		ref = node;
		return () => {
			if (navRef === node) navRef = null;
			if (ref === node) ref = null;
		};
	};
</script>

{#snippet nav()}
	<!-- The app's own mouse handlers run alongside the fluid hover's. -->
	<nav
		{@attach setRef}
		aria-label="Breadcrumb"
		data-slot="breadcrumb"
		class={cn('relative', className)}
		{...props}
		onmousemove={(e) => {
			onmousemove?.(e);
			hover.handlers.onmousemove(e);
		}}
		onmouseenter={(e) => {
			onmouseenter?.(e);
			hover.handlers.onmouseenter();
		}}
		onmouseleave={(e) => {
			onmouseleave?.(e);
			hover.handlers.onmouseleave();
		}}
		onclick={(e) => {
			onclick?.(e);
			hover.handlers.onclick(e);
		}}
	>
		<FluidHoverHighlight {hover} class={shape.bg} />
		{@render children?.()}
	</nav>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render nav()}</SizeProvider>
{:else}
	{@render nav()}
{/if}
