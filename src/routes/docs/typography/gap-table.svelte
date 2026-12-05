<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/page.tsx @ 6c7bfa59 (GAPS, GapTable) -->
<script lang="ts">
	/** Read from the sheet's own values, so it can't drift from them. Styled
	 *  like PropsTable. */
	import { fontWeights } from '#lib/font-weight.js';
	import { TYPESET_SPACE } from '#lib/typeset/generate.js';

	/** The sheet's gaps, named by the styles they sit around. A caption takes
	 *  the same room as the space under a heading. */
	const GAPS: Array<[gap: keyof typeof TYPESET_SPACE, label: string]> = [
		['section', 'Above display and title'],
		['subsection', 'Above subtitle'],
		['heading', 'Below display, title, and subtitle'],
		['block', 'Between body blocks'],
		['heading', 'Above caption'],
		['item', 'Between list items'],
		['rule', 'Around a divider'],
	];
	const th = 'px-3 py-2 text-left text-foreground';
</script>

<table
	class="w-full border-collapse text-site-body tabular-nums [&_th:first-child]:pl-0 [&_td:first-child]:pl-0"
>
	<thead>
		<tr class="border-b border-border">
			{#each ['Gap', 'Default', 'Compact'] as label (label)}
				<th class={th} style:font-variation-settings={fontWeights.semibold}>{label}</th>
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each GAPS as [gap, label] (label)}
			<tr class="border-b border-border/40">
				<td class="px-3 py-2 text-muted-foreground">{label}</td>
				<td class="px-3 py-2 text-foreground">{TYPESET_SPACE[gap].default}px</td>
				<td class="px-3 py-2 text-foreground">{TYPESET_SPACE[gap].compact}px</td>
			</tr>
		{/each}
	</tbody>
</table>
