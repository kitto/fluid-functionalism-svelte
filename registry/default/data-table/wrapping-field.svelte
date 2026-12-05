<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (WrappingField) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';

	/** The text editor for a column that wraps: a bare textarea that grows
	 *  with its text (to two lines for `lines: 2`, where the rest scrolls), so
	 *  the cell keeps the shape it has at rest. Sized by hand: field-sizing
	 *  isn't everywhere yet. */
	let {
		label,
		value,
		placeholder,
		maxLines,
		onChange,
		onKeyDown,
	}: {
		label: string;
		value: string;
		placeholder?: string;
		maxLines?: number;
		onChange: (value: string) => void;
		onKeyDown: (e: KeyboardEvent & { currentTarget: EventTarget & HTMLTextAreaElement }) => void;
	} = $props();

	const sizeClasses = useSize();
	let ref = $state<HTMLTextAreaElement | null>(null);
	$effect(() => {
		void value;
		const el = ref;
		if (!el) return;
		el.style.height = '0px';
		el.style.height = `${el.scrollHeight}px`;
	});
</script>

<textarea
	bind:this={ref}
	rows={1}
	aria-label={label}
	{value}
	{placeholder}
	oninput={(e) => onChange(e.currentTarget.value)}
	onkeydown={onKeyDown}
	class={cn(
		// The row's padding moves inside, so the whole cell takes the click.
		'-my-(--table-cell-py) block w-full min-w-0 resize-none bg-transparent px-0 py-(--table-cell-py)',
		'cursor-text text-foreground outline-none placeholder:text-muted-foreground',
		'whitespace-normal [overflow-wrap:anywhere]',
		maxLines === 2
			? 'max-h-[calc(2lh+2*var(--table-cell-py))] overflow-y-auto [scrollbar-width:none]'
			: 'overflow-hidden',
		// The touch size keeps iOS from zooming into the field.
		sizeClasses.field,
	)}
></textarea>
