<!-- Ported from mickadesign/fluid-functionalism registry/base/scroll-area.tsx @ 033f95e7 (ScrollArea) -->
<script lang="ts">
	// Scroll area built on Base UI — shape-system scrollbar, native overflow
	// fallback on touch-primary devices. Scrollbar
	// machinery adapted from Lina by SameerJS6 (https://lina.sameer.sh); built on
	// @base-ui/react/scroll-area, whose scrollbars stay mounted while scrollable
	// and expose hover/scroll state as data attributes instead of Radix's
	// show/hide presence animation.
	import { createAttachmentKey } from 'svelte/attachments';
	import { ScrollArea as ScrollAreaPrimitive } from '@mattpilott/base-ui-svelte/scroll-area';
	import { cn } from '#lib/utils.js';
	import { useTouchPrimary } from '#lib/hooks/use-touch-primary.svelte.js';
	import ScrollBar from './scroll-bar.svelte';
	import { setScrollAreaContext, type ScrollAreaProps } from './scroll-area.js';

	let {
		class: className,
		children,
		viewportClassName,
		orientation = 'vertical',
		ref = $bindable(null),
		...props
	}: ScrollAreaProps = $props();

	const isTouch = $derived.by(useTouchPrimary());
	setScrollAreaContext(() => isTouch);

	// Svelte: the primitive's root takes no ref; an attachment in its spread props reaches the div.
	const refKey = createAttachmentKey();
	const rootRef = {
		[refKey]: (node: HTMLDivElement) => {
			ref = node;
			return () => {
				if (ref === node) ref = null;
			};
		},
	};
</script>

{#if isTouch}
	<div
		bind:this={ref}
		role="group"
		data-slot="scroll-area"
		aria-roledescription="scroll area"
		class={cn('relative overflow-hidden', className)}
		{...props}
	>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			data-slot="scroll-area-viewport"
			class={cn(
				'size-full rounded-[inherit] focus-visible:outline-offset-[-1px]',
				orientation === 'vertical' && 'overflow-y-auto',
				orientation === 'horizontal' && 'overflow-x-auto',
				orientation === 'both' && 'overflow-auto',
				viewportClassName,
			)}
			tabindex={0}
		>
			{@render children?.()}
		</div>
	</div>
{:else}
	<ScrollAreaPrimitive.Root
		data-slot="scroll-area"
		class={cn('relative overflow-hidden', className)}
		{...props}
		{...rootRef}
	>
		<ScrollAreaPrimitive.Viewport
			data-slot="scroll-area-viewport"
			class={cn(
				'size-full rounded-[inherit] focus-visible:outline-offset-[-1px]',
				viewportClassName,
			)}
		>
			<!-- Content gives Base UI an intrinsic size to measure
			     horizontal overflow against. -->
			<ScrollAreaPrimitive.Content>
				{@render children?.()}
			</ScrollAreaPrimitive.Content>
		</ScrollAreaPrimitive.Viewport>
		{#if orientation !== 'horizontal'}<ScrollBar orientation="vertical" />{/if}
		{#if orientation !== 'vertical'}<ScrollBar orientation="horizontal" />{/if}
		{#if orientation === 'both'}<ScrollAreaPrimitive.Corner />{/if}
	</ScrollAreaPrimitive.Root>
{/if}
