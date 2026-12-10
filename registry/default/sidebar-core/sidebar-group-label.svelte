<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ d26eb157 (SidebarGroupLabel) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, useSizeVariant, typeClass } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import SlotElement from './slot-element.svelte';
	import {
		useSidebarGroup,
		useSnippetText,
		type SidebarGroupLabelProps,
	} from './sidebar-core.svelte.js';

	let {
		class: className,
		render,
		label,
		children,
		style,
		ref = $bindable(null),
		...props
	}: SidebarGroupLabelProps = $props();

	const sizeVariant = $derived.by(useSizeVariant());
	const sizeClasses = useSize();
	const groupContext = useSidebarGroup();
	const group = $derived(groupContext());
	const shape = useShape();
	const icons = useIcons();
	const ChevronRightIcon = $derived(icons['chevron-right']);

	// Truncate only the leading text; element children (count badges,
	// trailing controls) stay flex siblings so the row's gap keeps spacing
	// them — same split MenuRowLabel does for menu rows.
	// Svelte: the leading text is `label`, or `children` given as a string. Without `label`, a
	// snippet that renders only text is the leading text (useSnippetText reads the DOM to tell).
	const snippet = $derived(typeof children === 'function' ? children : undefined);
	const probe = useSnippetText();
	const probing = $derived(label === undefined && !!snippet);
	const leadingText = $derived(label ?? (typeof children === 'string' ? children : undefined));
	const rest = $derived(probing ? undefined : snippet);

	function attachRef(node: HTMLElement) {
		ref = node;
		return () => {
			if (ref === node) ref = null;
		};
	}
</script>

{#snippet labelContent()}
	{#if probing}
		<!-- Svelte: a snippet that renders text alone is the leading text, in the truncating
		     span. The server can't tell, so it draws every snippet there, and the span is
		     `contents` when it holds an element, as it is once the page is up. -->
		<span
			{@attach probe.attach}
			class={probe.mounted
				? probe.textOnly
					? 'min-w-0 truncate'
					: 'contents'
				: 'min-w-0 truncate has-[>*]:contents'}>{@render snippet?.()}</span
		>
	{:else if leadingText}<span class="min-w-0 truncate">{leadingText}</span>{/if}{@render rest?.()}
{/snippet}

{#snippet toggleContent()}
	{@render labelContent()}
	<!-- The chevron occupies an action-sized box, so it reads as one more
	     icon in the row rather than a smaller glyph tacked on the end.
	     One chevron-right glyph for both states, sprung 90° to point
	     down while the group is open — the motion wrapper is what
	     animates: Tailwind's rotate-* sets the standalone CSS `rotate`
	     property, which transition-transform never covers. While open
	     the whole box collapses to zero width at rest so the label text
	     keeps the full row; hover/focus (or an open action popup)
	     reveals it. Collapsed keeps it visible as the reopen cue. -->
	<!-- No width/opacity transition: animating the box's width slides
	     the glyph in from the side — the chevron should simply be
	     there once the header is hovered. -->
	<span
		class={cn(
			'ml-auto flex h-6 shrink-0 items-center justify-center overflow-hidden',
			// Svelte: a hovered header action counts as an open one (see actionHover).
			group!.open && (group!.actionOpen || group!.actionHover)
				? 'w-6 opacity-100'
				: group!.open
					? 'w-0 opacity-0 group-hover/group-header:w-6 group-hover/group-header:opacity-100 group-focus-within/group-header:w-6 group-focus-within/group-header:opacity-100 pointer-coarse:w-6 pointer-coarse:opacity-100'
					: 'w-6 opacity-100',
		)}
	>
		<span
			class="inline-flex"
			{@attach motion(() => ({
				animate: { rotate: group!.open ? 90 : 0 },
				transition: spring.fast,
			}))}
		>
			<ChevronRightIcon size={sizeClasses.icon} strokeWidth={1.5} class="shrink-0" />
		</span>
	</span>
{/snippet}

<!-- Inside a collapsible group the label becomes the toggle. Design
     treatment is unchanged — hover only raises the label's contrast and
     reveals a chevron (kept visible while collapsed as the reopen cue). -->
{#if group}
	<!-- Header hover scope: hovering anywhere on the row reveals the label's
	     chevron. Svelte: the scope holds the label only; the header actions
	     report their own hover (see actionHover). -->
	<div class="group/group-header w-full">
		<SlotElement
			{render}
			defaultTag="button"
			elementRef={attachRef}
			props={{
				type: render ? undefined : 'button',
				'data-sidebar': 'group-label',
				'aria-expanded': group.open,
				'aria-controls': group.contentId,
				onclick: group.toggle,
				// The action cluster overlays the label's right edge, so the label
				// pads past it — far enough that the hover-revealed chevron lands
				// one cluster gap (4px) to its left and the whole trailing run
				// keeps a single rhythm. Cluster width is 24px per action plus 4px
				// between them; add that gap again, less the 8px the group's
				// padding already gives back: 28n + 6. The cluster is always
				// visible, so the reservation is permanent.
				style:
					[
						group.actionsCount > 0
							? `--group-actions-pad: ${group.actionsCount * 28 + 6}px`
							: undefined,
						style,
					]
						.filter(Boolean)
						.join('; ') || undefined,
				class: cn(
					'flex h-8 w-full shrink-0 cursor-pointer select-none items-center gap-2 px-2 text-left text-muted-foreground outline-none',
					'transition-colors duration-80 hover:text-muted-foreground',
					group.actionsCount > 0 && 'pr-[var(--group-actions-pad)]',
					'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
					shape.item,
					typeClass('caption', sizeVariant),
					className,
				),
				...props,
			}}
			children={toggleContent}
		/>
	</div>
{:else}
	<SlotElement
		{render}
		defaultTag="div"
		elementRef={attachRef}
		props={{
			'data-sidebar': 'group-label',
			class: cn(
				'flex h-8 shrink-0 items-center gap-2 px-2 text-muted-foreground outline-none',
				typeClass('caption', sizeVariant),
				className,
			),
			style,
			...props,
		}}
		children={labelContent}
	/>
{/if}
