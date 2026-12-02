<!-- Svelte: our fixture for the icon pack test. Reads the slot the way components do. -->
<script lang="ts">
	import { useIcons, type IconName } from '#lib/icon-context/index.js';

	let {
		name,
		size,
		strokeWidth,
		class: className,
	}: { name: IconName; size?: number; strokeWidth?: number; class?: string } = $props();
	const icons = useIcons();
	const Icon = $derived(icons[name]);
</script>

<span data-testid="slot"><Icon {size} {strokeWidth} class={className} /></span>
