<script lang="ts">
	import {
		ContextMenu,
		ContextMenuTrigger,
		ContextMenuContent,
	} from '#lib/components/ui/context-menu/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';

	let {
		onOpenChange,
		onSelect,
		filter,
		disabled = false,
		useRender = false,
	}: {
		onOpenChange?: (open: boolean) => void;
		onSelect?: (label: string) => void;
		filter?: (target: Element) => boolean;
		disabled?: boolean;
		useRender?: boolean;
	} = $props();
</script>

<button type="button">Before</button>
<ContextMenu {onOpenChange} {disabled}>
	{#if useRender}
		<ContextMenuTrigger {filter}>
			{#snippet render(props)}
				<section {...props} data-testid="area">
					<span data-row="">Row</span>
					<input aria-label="Field" />
				</section>
			{/snippet}
		</ContextMenuTrigger>
	{:else}
		<ContextMenuTrigger {filter} data-testid="area" tabindex={-1}>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<span data-row="" tabindex="0">Row</span>
			<span data-gap="">Gap</span>
			<input aria-label="Field" />
		</ContextMenuTrigger>
	{/if}
	<ContextMenuContent class="w-56">
		<MenuItem index={0} label="Back" onSelect={() => onSelect?.('Back')} />
		<MenuItem index={1} label="Reload" onSelect={() => onSelect?.('Reload')} />
	</ContextMenuContent>
</ContextMenu>
