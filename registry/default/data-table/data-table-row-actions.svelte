<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (DataTableRowActions) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	export interface DataTableRowActionsProps {
		/** MenuItems, numbered from 0 with `index`. */
		children: Snippet;
		/** The trigger's accessible name. @default "Row actions" */
		label?: string;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		DropdownContent,
		DropdownMenu,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';

	/** The ⋯ menu at the end of a row. Its 28px button overhangs the line box
	 *  evenly, so the row keeps its height on either step of the ladder. */
	let { children, label = 'Row actions' }: DataTableRowActionsProps = $props();
	const icons = useIcons();
	const More = $derived(icons['more-horizontal']);
	// Compact toolbar buttons are 28px, centered 14px from the edge; the row
	// button moves 4px out to stay under them (18px at the default step, with
	// rowActionsColumn's padding).
	const size = useSize();
	const compact = $derived(size.variant === 'compact');
</script>

<span class={cn('flex h-[1lh] items-center justify-end', compact && '-mr-1')}>
	<DropdownMenu>
		<DropdownTrigger>
			{#snippet render(props)}
				<!-- Its ring drawn inside: flush with the cell's edge in compact,
				     an outer ring was cut off by the cell and the scroll box. -->
				<Button
					{...props}
					variant="ghost"
					size="icon-compact"
					aria-label={label}
					class="focus-visible:ring-inset"
				>
					<More />
				</Button>
			{/snippet}
		</DropdownTrigger>
		<!-- Short actions: the submenu width, not the 288px default. -->
		<DropdownContent align="end" class="w-56">
			{@render children()}
		</DropdownContent>
	</DropdownMenu>
</span>
