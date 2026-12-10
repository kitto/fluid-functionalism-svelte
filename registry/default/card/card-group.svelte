<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (CardGroup) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import {
		resetCardContext,
		setCardGroupContext,
		type CardGroupProps,
		type CardSlot,
	} from './card.svelte.js';

	let {
		orientation = 'card',
		columns = 1,
		border = 'none',
		separated = false,
		fluidHover = true,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CardGroupProps = $props();

	const shape = useShape();

	// The card under the pointer lights, in a column or a grid alike; the
	// gaps between cards light nothing, so a click there lands nowhere.
	const hover = useFluidHover(() => ref);

	// Assign each valid child a stable fluid hover index so callers never thread
	// one through by hand (Table asks for it; here the group owns it).
	// Svelte: each card claims a slot as it starts, in document order, and the slots are put
	// in document order again whenever the cards move.
	let slots = $state.raw<CardSlot[]>([]);
	const count = $derived(slots.length);
	// Which card is selected — so its neighbours can drop the divider that
	// would otherwise slice through the selection fill.
	const selectedIndex = $derived(slots.findIndex((slot) => slot.selected()));

	const outlined = $derived(border === 'outlined');
	const divided = $derived(!separated);

	function sort() {
		if (slots.some((slot) => !slot.element)) return;
		const sorted = [...slots].sort((a, b) =>
			a.element!.compareDocumentPosition(b.element!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
		);
		if (sorted.some((slot, i) => slot !== slots[i])) slots = sorted;
	}

	resetCardContext();
	setCardGroupContext({
		get registerItem() {
			return hover.registerItem;
		},
		get activeIndex() {
			return hover.activeIndex;
		},
		get selectedIndex() {
			return selectedIndex;
		},
		get orientation() {
			return orientation;
		},
		get columns() {
			return columns;
		},
		get count() {
			return count;
		},
		get separated() {
			return separated;
		},
		get divided() {
			return divided;
		},
		get outlined() {
			return outlined;
		},
		get fluidHover() {
			return fluidHover;
		},
		get element() {
			return ref;
		},
		claim: (selected) => {
			const slot: CardSlot = { selected, element: null };
			slots = [...slots, slot];
			return slot;
		},
		release: (slot) => {
			slots = slots.filter((s) => s !== slot);
		},
		indexOf: (slot) => slots.indexOf(slot),
		sort,
	});

	// Svelte: a keyed list that reorders its cards moves their elements; number them again.
	$effect(() => {
		const node = ref;
		if (!node) return;
		const observer = new MutationObserver(sort);
		observer.observe(node, { childList: true });
		return () => observer.disconnect();
	});
</script>

<div
	bind:this={ref}
	{...props}
	data-slot="card-group"
	data-orientation={orientation}
	class={cn(
		'relative grid',
		// A shared frame clips the highlight + dividers to its rounded
		// corners; separated tiles clip themselves.
		outlined && !separated && `border border-border/60 overflow-hidden ${shape.container}`,
		separated ? 'gap-2' : 'gap-0',
		className,
	)}
	style:grid-template-columns="repeat({Math.max(1, columns)}, minmax(0, 1fr))"
	onmouseenter={fluidHover ? hover.handlers.onmouseenter : undefined}
	onmousemove={fluidHover ? hover.handlers.onmousemove : undefined}
	onmouseleave={fluidHover ? hover.handlers.onmouseleave : undefined}
	onclick={fluidHover ? hover.handlers.onclick : undefined}
>
	<!-- Fluid hover highlight — a single magnetic layer that springs to the
	     card nearest the cursor, previewing where a click will land. -->
	<FluidHoverHighlight {hover} hidden={!fluidHover} class={cn('z-0', shape.container)} />

	{@render children?.()}
</div>
