<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (CellTextEditor) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { EXPANDED_MAX, textWidth } from './data-table.svelte.js';

	/** A one-line cell's editor while it has focus: a bare textarea on the
	 *  cell's own line while the text fits; once it's wider than the cell, a
	 *  raised field over the cells beside and below (a hairline, the card
	 *  fill, the shape's corners) as wide as the text up to 400px, past which
	 *  the text wraps and the field grows down. Its first line stays exactly
	 *  where the cell's text was. Enter finishes. */
	let {
		label,
		value,
		placeholder,
		onChange,
		onDone,
	}: {
		label: string;
		value: string;
		placeholder?: string;
		onChange: (value: string) => void;
		onDone: () => void;
	} = $props();

	const sizeClasses = useSize();
	const shape = useShape();
	let ref = $state<HTMLTextAreaElement | null>(null);
	let width = $state<number | null>(null);
	// Sized from the text, in the handlers that change it: no extra render.
	const measure = (el: HTMLTextAreaElement) => {
		const room = el.parentElement?.clientWidth ?? 0;
		const text = textWidth(el, el.value || el.placeholder);
		// 8px of padding a side, the 1px hairline, room for the caret.
		if (text <= room) {
			width = null;
			return;
		}
		// Raised, it stops short of the frozen columns on the right (or the
		// box's edge) and wraps instead: past them it slid under the row
		// menus with the text still being typed.
		let cap = EXPANDED_MAX;
		const parent = el.parentElement;
		const box = el.closest<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (parent && box) {
			let edge = box.getBoundingClientRect().right;
			el.closest('tr')
				?.querySelectorAll<HTMLElement>('.ff-pin-r')
				.forEach((pinned) => {
					if (!pinned.contains(el)) edge = Math.min(edge, pinned.getBoundingClientRect().left);
				});
			// From the field's left edge (9px out from its cell's text), 4px
			// clear of that edge.
			cap = Math.min(cap, Math.floor(edge - (parent.getBoundingClientRect().left - 9) - 4));
		}
		width = Math.max(room + 18, Math.min(cap, Math.ceil(text) + 22));
	};
	$effect(() => {
		const el = ref;
		if (!el) return;
		el.focus();
		el.setSelectionRange(el.value.length, el.value.length);
		measure(el);
	});
	// While the field is open the table holds still, both ways: the field
	// hangs from its cell, and scrolled, it slid under the frozen columns
	// and the header with the text still being typed. A mark the table's
	// styles read (PIN_CSS), not an inline style: the scroll box rewrites
	// its own on every render.
	$effect(() => {
		const box = ref?.closest<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (!box) return;
		// And no row lights up: the fill under a field being typed in (or
		// under whichever row the pointer rests on meanwhile) reads as
		// something to click. The same kind of mark, on the table's root.
		const root = box.closest<HTMLElement>('[data-ff-table]');
		// Counted: the next cell's field can open before this one closes,
		// and its marks must outlast this one's cleanup.
		const open = (Number(box.dataset.textEditors) || 0) + 1;
		box.dataset.textEditors = String(open);
		box.setAttribute('data-scroll-held', '');
		root?.setAttribute('data-text-editing', '');
		return () => {
			const left = (Number(box.dataset.textEditors) || 1) - 1;
			if (left > 0) {
				box.dataset.textEditors = String(left);
				return;
			}
			delete box.dataset.textEditors;
			box.removeAttribute('data-scroll-held');
			root?.removeAttribute('data-text-editing');
		};
	});
	// The raised field's height follows its wrapped text.
	$effect(() => {
		void value;
		const w = width;
		const el = ref;
		if (!el) return;
		el.style.height = '';
		if (w !== null) el.style.height = `${el.scrollHeight}px`;
	});
	const raised = $derived(width !== null);
</script>

<textarea
	bind:this={ref}
	rows={1}
	aria-label={label}
	{value}
	{placeholder}
	data-cell-expanded={raised || undefined}
	oninput={(e) => {
		measure(e.currentTarget);
		onChange(e.currentTarget.value);
	}}
	onkeydown={(e) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			onDone();
		}
	}}
	onblur={onDone}
	style:width={raised ? `${width}px` : undefined}
	class={cn(
		'block min-w-0 resize-none overflow-hidden text-foreground outline-none placeholder:text-muted-foreground',
		raised
			? [
					// Out 9px (8px padding, the hairline) and up to the row's top,
					// its padding putting the first line where the cell's was.
					'absolute -left-[9px] -top-(--table-cell-py) z-30 border border-border bg-card',
					'min-h-[calc(1lh+2*var(--table-cell-py))] px-2 py-[calc(var(--table-cell-py)-1px)]',
					'whitespace-pre-wrap [overflow-wrap:anywhere]',
					shape.input,
				]
			: 'h-[1lh] w-full whitespace-nowrap bg-transparent p-0',
		// The touch size keeps iOS from zooming into the field.
		sizeClasses.field,
	)}
></textarea>
