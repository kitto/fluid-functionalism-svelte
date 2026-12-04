<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Chevron.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { ChevronProps } from './props.js';

	let { size = 24, orientation = 'left', class: className, style }: ChevronProps = $props();
</script>

<svg class={className} {style} width={size} height={size} viewBox="0 0 24 24">
	{#if orientation === 'up'}
		<polygon points="6.77 17 12.5 11.43 18.24 17 20 15.28 12.5 8 5 15.28" />
	{/if}
	{#if orientation === 'down'}
		<polygon points="6.77 8 12.5 13.57 18.24 8 20 9.72 12.5 17 5 9.72" />
	{/if}
	{#if orientation === 'left'}
		<polygon
			points="16 18.112 9.81111111 12 16 5.87733333 14.0888889 4 6 12 14.0888889 20"
		/>
	{/if}
	{#if orientation === 'right'}
		<polygon
			points="8 18.112 14.18888889 12 8 5.87733333 9.91111111 4 18 12 9.91111111 20"
		/>
	{/if}
</svg>
