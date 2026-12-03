<!-- Ported from mickadesign/fluid-functionalism registry/base/tabs.tsx @ 6c7bfa59 (TabsPanel) -->
<script lang="ts">
	// Rendered outside <Tabs> at every call site, so it cannot use Base UI's
	// TabsPrimitive.Panel (which requires the TabsPrimitive.Root context). It stays a plain tabpanel
	// linked to its tab through the shared idPrefix.
	import { cn } from '#lib/utils.js';
	import type { TabsPanelProps } from './tabs.js';

	let {
		index,
		selectedIndex,
		idPrefix,
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: TabsPanelProps = $props();

	const isSelected = $derived(selectedIndex === index);
</script>

<div
	bind:this={ref}
	id={`${idPrefix}-panel-${index}`}
	role="tabpanel"
	aria-labelledby={`${idPrefix}-tab-${index}`}
	hidden={!isSelected}
	tabindex={-1}
	class={cn('outline-none', className)}
	{...props}
>
	{#if isSelected}{@render children?.()}{/if}
</div>
