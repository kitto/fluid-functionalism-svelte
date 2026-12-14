<!-- Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/breadcrumb.tsx @ d26eb157 (EllipsisMenu) -->
<script lang="ts">
	// The collapsed middle as a menu. A menu that opens on hover already shows
	// the hidden steps, so only a click-to-open menu gets the tooltip counting
	// them; it steps aside while the menu is open, so the two never stack.
	// Shared by the playground and the doc page's examples.
	import { BreadcrumbButton, BreadcrumbEllipsis } from '#lib/components/ui/breadcrumb/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { BREADCRUMB_MENU_CLASS, hiddenLabel } from './breadcrumb.js';

	let { hidden, openOnHover = true }: { hidden: string[]; openOnHover?: boolean } = $props();
	let open = $state(false);
</script>

{#snippet trigger(extra: Record<string, unknown>)}
	<DropdownTrigger {...extra} {openOnHover}>
		{#snippet render(props)}
			<BreadcrumbButton {...props} aria-label={`Show ${hiddenLabel(hidden.length)}`}>
				<BreadcrumbEllipsis />
			</BreadcrumbButton>
		{/snippet}
	</DropdownTrigger>
{/snippet}

<DropdownMenu {open} onOpenChange={(next) => (open = next)}>
	{#if openOnHover}
		{@render trigger({})}
	{:else}
		<Tooltip
			content={hiddenLabel(hidden.length)}
			side="bottom"
			forceOpen={open ? false : undefined}
		>
			{#snippet children(props)}{@render trigger(props)}{/snippet}
		</Tooltip>
	{/if}
	<DropdownContent class={BREADCRUMB_MENU_CLASS}>
		{#each hidden as label, i (label)}
			<MenuItem index={i} {label} />
		{/each}
	</DropdownContent>
</DropdownMenu>
