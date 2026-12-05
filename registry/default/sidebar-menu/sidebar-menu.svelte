<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 033f95e7 (SidebarMenu) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import {
		setMenuScopeContext,
		useMenuScope,
		type SidebarMenuProps,
	} from './sidebar-menu.svelte.js';

	let {
		class: className,
		size,
		focusRing,
		children,
		ref = $bindable(null),
		...props
	}: SidebarMenuProps = $props();

	const scope = useMenuScope(
		() => ref,
		() => ({ focusRing }),
	);
	setMenuScopeContext(scope.value);
	const shape = useShape();
	const overlays = $derived(scope.overlays);
</script>

{#snippet content()}
	<ul
		bind:this={ref}
		data-sidebar="menu"
		class={cn('relative flex w-full min-w-0 flex-col gap-0.5 select-none', className)}
		{...scope.containerProps}
		{...props}
	>
		{#if overlays.isMeasured}
			<!-- Active row backgrounds — one per active row (see activeRects above) -->
			{#each overlays.activeRects as active (active.key)}
				<div
					class={`absolute ${shape.bg} bg-active pointer-events-none`}
					{@attach motion(() => ({
						initial: false,
						animate: {
							top: active.rect.top,
							left: active.rect.left,
							width: active.rect.width,
							height: active.rect.height,
							opacity: 1,
						},
						transition: active.rowChanged
							? { ...spring.moderate, opacity: { duration: 0.08 } }
							: { duration: 0 },
					}))}
					out:presence={{ exit: { opacity: 0, transition: spring.moderate.exit } }}
				></div>
			{/each}

			<!-- Hover background. Fades in at the first hovered row; snaps (no
			     travel) when only a reflow moved the rows underneath. -->
			<FluidHoverHighlight
				rect={overlays.hoverRect}
				session={overlays.session}
				class={shape.bg}
				transition={overlays.hoverRowChanged ? undefined : false}
			/>

			<!-- Focus ring -->
			{#if overlays.focusRect}
				{@const focusRect = overlays.focusRect}
				<div
					class={`absolute ${shape.focusRing} pointer-events-none z-20 border border-[color:var(--focus-ring,#6B97FF)]`}
					{@attach motion(() => ({
						initial: false,
						animate: {
							left: focusRect.left - 2,
							top: focusRect.top - 2,
							width: focusRect.width + 4,
							height: focusRect.height + 4,
						},
						transition: overlays.focusRowChanged
							? { ...spring.fast, opacity: { duration: 0.08 } }
							: { duration: 0 },
					}))}
					out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
				></div>
			{/if}
		{/if}
		{@render children?.()}
	</ul>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render content()}</SizeProvider>
{:else}
	{@render content()}
{/if}
