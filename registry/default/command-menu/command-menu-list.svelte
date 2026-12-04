<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenuList) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { CommandMenuItemData } from './command-menu.svelte.js';

	export interface CommandMenuListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** Custom rows: return a CommandMenuItem (or anything built on one) per
		 *  visible item. Default renders `<CommandMenuItem value={item.value} />`.
		 *  Svelte: a snippet that takes the item and its index. */
		renderItem?: Snippet<[CommandMenuItemData, number]>;
		/** Static children of the list, e.g. CommandMenuEmpty. */
		children?: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { useCommandMenu } from './command-menu.svelte.js';
	import CommandMenuIndex from './command-menu-index.svelte';
	import CommandMenuItem from './command-menu-item.svelte';

	// ---------------------------------------------------------------------------
	// CommandMenuList — the scrolling rows under a divider, grouped by heading,
	// with the fluid hover fill.
	// ---------------------------------------------------------------------------

	let {
		class: className,
		children,
		renderItem,
		ref = $bindable(null),
		...props
	}: CommandMenuListProps = $props();

	const listShape = usePopupShape();
	const ctx = useCommandMenu();
	const fill = ctx.fill;
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const empty = $derived(ctx.rows.length === 0);
	let listEl = $state<HTMLDivElement | null>(null);

	// The pointer leaving the list keeps the highlight where it was: Enter
	// still has a target, and the fill stays on the row the field points at.
	let lastActive: number | null = null;
	$effect.pre(() => {
		if (fill.activeIndex !== null) lastActive = fill.activeIndex;
	});
	const handleMouseLeave = () => {
		ctx.listHandlers.onmouseleave();
		ctx.setActiveIndex(lastActive);
	};

	// No results keeps the height the last results showed (what was on
	// screen of it, not what scrolled), so the message sits where the rows
	// were and the palette doesn't jump on each keystroke into and out of
	// an empty query. The rows' own height takes over again once they return.
	let shownHeight = 0;
	$effect(() => {
		void ctx.rows.length;
		const node = listEl;
		if (!node) return;
		if (empty) {
			node.style.minHeight = shownHeight ? `${shownHeight}px` : '';
			return;
		}
		node.style.minHeight = '';
		const viewport = node.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
		shownHeight = Math.min(node.offsetHeight, viewport?.clientHeight ?? Infinity);
	});

	const bindList = (node: HTMLDivElement) => {
		listEl = node;
		ctx.setList(node);
		ref = node;
		return () => {
			if (listEl === node) listEl = null;
			if (ctx.list === node) ctx.setList(null);
			if (ref === node) ref = null;
		};
	};
</script>

<!-- Not the popup viewport class: a palette is sized by its rows up to
     its shell's max-height, which leaves every box on the way
     indefinite, so a percentage height on the viewport never resolves.
     Flex does what percentages cannot: the area shrinks to what the
     shell leaves it, and the viewport shrinks with it (min-h-0) and
     scrolls; short content sizes both to the rows.
     scroll-divider draws the edges: the top hairline rides the header
     line (pulled up 1px onto it) and strengthens once rows pass under
     it; the bottom hairline stands while rows continue below and goes at
     the end, which is why the footer draws no line of its own. With no
     footer the list is the panel's last child and that hairline would
     land on the panel's own bottom edge and double it, so it is dropped. -->
<ScrollArea
	class="scroll-divider flex min-h-0 flex-1 flex-col border-t border-border/60 [&::before]:!-top-px [&:last-child::after]:!hidden"
	viewportClassName="min-h-0 flex-1 [&>div[style]]:!block [&>div[style]]:!min-w-0 [--scroll-fade-size:32px] scroll-fade"
>
	<!-- A row click must not blur the field: the palette is driven from
	     the keyboard, and the click already picked. -->
	<!-- The list is the fill's offsetParent, so rows and fill scroll
	     together inside the viewport. Padding collapses when empty, and
	     the message centers in the height the rows left. -->
	<div
		{@attach bindList}
		id={ctx.listId}
		role="listbox"
		tabindex={-1}
		data-slot="command-menu-list"
		data-empty={empty || undefined}
		onmouseenter={ctx.listHandlers.onmouseenter}
		onmousemove={ctx.listHandlers.onmousemove}
		onmouseleave={handleMouseLeave}
		onclick={ctx.listHandlers.onclick}
		onmousedown={(e) => e.preventDefault()}
		class={cn(
			'relative flex flex-col gap-1 p-1 outline-none data-[empty]:justify-center data-[empty]:p-0',
			className,
		)}
		{...props}
	>
		<FluidHoverHighlight hover={fill} class={listShape.bg} />
		{@render children?.()}
		{#each ctx.sections as section, sectionIndex (section.id)}
			<!-- Ids from the section's position, never its heading text: a
			     heading with a space ("Go to") would split aria-labelledby
			     into two ids that exist nowhere. -->
			{@const headingId = section.heading ? `${ctx.listId}-group-${sectionIndex}` : undefined}
			<div role="group" aria-labelledby={headingId} class="flex flex-col gap-0.5">
				{#if section.heading}
					<div
						id={headingId}
						role="presentation"
						class={cn(
							'flex shrink-0 items-center text-muted-foreground',
							compact ? 'h-6 px-1.5' : 'h-7 px-2',
							typeClass('caption', compact ? 'compact' : 'default'),
						)}
					>
						{section.heading}
					</div>
				{/if}
				{#each section.items as item, i (item.value)}
					{@const index = section.start + i}
					<CommandMenuIndex {index}>
						{#if renderItem}
							{@render renderItem(item, index)}
						{:else}
							<CommandMenuItem value={item.value} />
						{/if}
					</CommandMenuIndex>
				{/each}
			</div>
		{/each}
	</div>
</ScrollArea>
