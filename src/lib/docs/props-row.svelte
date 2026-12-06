<!-- Ported from mickadesign/fluid-functionalism lib/docs/PropsTable.tsx @ 033f95e7 (PropRow) -->
<script lang="ts">
	import Description from './description.svelte';
	import type { PropDef } from './api/types.js';

	let { prop, showDefault }: { prop: PropDef; showDefault: boolean } = $props();
</script>

<tr class="border-b border-border/40">
	<!-- A one-word name stays whole and the column grows to fit it
	     (.reveal-landing-subtle must not break at its hyphens). A name of
	     several words (a hook's whole signature, a list of methods) wraps
	     past 160px: left to grow, one took 400px and pushed the
	     descriptions off the table. The cap sits on a block inside the
	     cell, since a table cell ignores its own max-width; w-max keeps
	     the column from squeezing a short name onto several lines. -->
	<td class="px-3 py-2 text-foreground font-mono text-site-caption">
		<div class={/\s/.test(prop.name) ? 'w-max max-w-40' : 'whitespace-nowrap'}>
			<!-- A signature may break after its "(". -->
			{#each prop.name.split('(') as part, i (i)}{#if i > 0}(<wbr />{/if}{part}{/each}
		</div>
	</td>
	<!-- A long type breaks anywhere rather than holding the column open:
	     its longest token alone set a 180px floor. -->
	<td class="px-3 py-2 text-muted-foreground font-mono text-site-caption [overflow-wrap:anywhere]">
		{prop.type}
	</td>
	{#if showDefault}
		<td
			class="px-3 py-2 text-muted-foreground font-mono text-site-caption [overflow-wrap:anywhere]"
		>
			{prop.default ?? '—'}
		</td>
	{/if}
	<td class="px-3 py-2 text-muted-foreground">
		<Description text={prop.description} />
	</td>
</tr>
