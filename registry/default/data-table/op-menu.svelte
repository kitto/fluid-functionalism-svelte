<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (OpMenu) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { SizeVariant } from '#lib/size-context/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import {
		DropdownContent,
		DropdownMenu,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';

	/** What a filter matches, as a word that opens its own menu: "is" or
	 *  "is not", "between", "before" or "after". */
	let {
		triggerRef = $bindable(null),
		class: className,
		label,
		word,
		ops,
		current,
		size,
		onPick,
	}: {
		triggerRef?: HTMLButtonElement | null;
		class?: string;
		label: string;
		word: string;
		ops: readonly string[];
		current: string;
		size?: SizeVariant;
		onPick: (op: string) => void;
	} = $props();
</script>

<DropdownMenu {size}>
	<DropdownTrigger>
		{#snippet render(props)}
			<button
				{...props}
				bind:this={triggerRef}
				type="button"
				aria-label={`${label}: ${word}`}
				class={cn(
					'shrink-0 cursor-pointer whitespace-nowrap transition-colors duration-80 hover:text-foreground',
					className,
				)}
			>
				{word}
			</button>
		{/snippet}
	</DropdownTrigger>
	<DropdownContent align="start" class="w-36" checkedIndex={ops.indexOf(current)}>
		{#each ops as o, i (o)}
			<MenuItem
				index={i}
				label={o.charAt(0).toUpperCase() + o.slice(1)}
				checked={o === current}
				onSelect={() => onPick(o)}
			/>
		{/each}
	</DropdownContent>
</DropdownMenu>
