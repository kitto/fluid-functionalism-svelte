<!-- Svelte: our fixture for the icon pack test. Draws one slot from the map passed to IconProvider. -->
<script lang="ts">
	import { IconProvider, type IconComponent, type IconName } from '#lib/icon-context/index.js';
	import SlotIcon from './SlotIcon.svelte';

	let {
		icons,
		name,
		size,
		strokeWidth,
		class: className,
	}: {
		icons: Partial<Record<IconName, IconComponent>>;
		name: IconName;
		size?: number;
		strokeWidth?: number;
		class?: string;
	} = $props();
</script>

<IconProvider {icons}>
	<SlotIcon {name} {size} {strokeWidth} class={className} />
</IconProvider>
