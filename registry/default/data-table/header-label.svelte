<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (HeaderLabel, Icon14) -->
<script lang="ts">
	import type { IconComponent } from '#lib/icon-context/index.js';

	/** A header's icon and title. The 14px icon sits 4px before the title in
	 *  the header's own muted color, so it labels without competing. */
	/** A header's icon and title; a column squeezed narrower than its title
	 *  ends the title in an ellipsis instead of cutting it at the edge. */
	let { icon: Icon, title }: { icon?: IconComponent; title: string } = $props();
</script>

{#if !Icon}
	<span class="inline-block max-w-full truncate align-top">{title}</span>
{:else}
	<span class="inline-flex max-w-full items-center gap-1 align-top">
		<Icon size={14} aria-hidden="true" class="shrink-0" />
		<span class="min-w-0 truncate">{title}</span>
	</span>
{/if}
