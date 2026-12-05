<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (RowHandle) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { useIsMac } from '#lib/components/ui/command-menu/index.js';

	/** A row's handle: press and drag to move the row. Like the row's empty
	 *  box, the grip you see on the pointer's row is the one the highlight
	 *  carries; this one shows under the pointer itself (darker), on touch
	 *  screens, and while its column is pinned over scrolling content. It is
	 *  there only while rows can move (DataTable marks the table). */
	const size = useSize();
	const compact = $derived(size.variant === 'compact');
	const icons = useIcons();
	const Grip = $derived(icons['grip-vertical']);
	const mac = $derived.by(useIsMac());
</script>

<!-- Over the row above: the pointer passes through to it. -->
<Tooltip
	hoverable={false}
	side="top"
	content="Drag to move"
	shortcut={[mac ? '⌥' : 'Alt', '↑', '↓']}
>
	{#snippet children(props)}
		<button
			{...props}
			type="button"
			tabindex={-1}
			data-row-handle=""
			aria-label="Drag to move row"
			aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
			class={cn(
				'-my-(--table-cell-py) hidden h-[calc(1lh+2*var(--table-cell-py))] w-4 cursor-grab touch-none items-center justify-center text-foreground outline-none select-none [[data-row-reorder]_&]:flex',
				'opacity-0 transition-opacity duration-80 group-[.is-active]/row:opacity-(--ff-frozen,0) hover:opacity-100! [@media(hover:none)]:opacity-100',
			)}
		>
			<Grip size={compact ? 14 : 16} strokeWidth={1.5} />
		</button>
	{/snippet}
</Tooltip>
