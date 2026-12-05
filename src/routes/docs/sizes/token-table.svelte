<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/page.tsx @ 6c7bfa59 (TokenTable) -->
<script lang="ts">
	import { fontWeights } from '#lib/font-weight.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';

	const TOKEN_ROWS: Array<{ token: string; applies: string; def: string; compact: string }> = [
		{
			token: 'control',
			applies: 'Controls and rows — shared so menu rows line up with their trigger',
			def: 'h-9 · 36px',
			compact: 'h-7 · 28px',
		},
		{
			token: 'segmentItem + segmentPad',
			applies: 'Segmented tabs inside their padded list',
			def: '28px + 4px = 36px',
			compact: '24px + 2px = 28px',
		},
		{
			token: 'text',
			applies: 'Labels inside controls (the body role)',
			def: '13px / 20px',
			compact: '12px / 18px',
		},
		{
			token: 'field',
			applies:
				"Text in editable fields: the body role, 16px on touch screens so iOS doesn't zoom on focus",
			def: '13px / 20px, 16px on touch',
			compact: '12px / 18px, 16px on touch',
		},
		{
			token: 'icon',
			applies: 'Leading/trailing icons, checkbox square, radio circle',
			def: '16px',
			compact: '14px',
		},
		{
			token: 'px / itemPx',
			applies: 'Control / row horizontal padding',
			def: '12px / 8px',
			compact: '10px / 6px',
		},
		{
			token: 'gap',
			applies: 'Icon-to-label and control-to-control gap',
			def: '8px',
			compact: '4px',
		},
	];
</script>

<ScrollArea orientation="horizontal" viewportClassName="scroll-fade-x" class="w-full">
	<table
		class="w-full min-w-[560px] text-site-body border-collapse [&_th:first-child]:pl-0 [&_td:first-child]:pl-0"
	>
		<thead>
			<tr class="border-b border-border">
				{#each ['Token', 'Applies to', 'Default', 'Compact'] as h (h)}
					<th
						class="px-3 py-2 text-left text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						{h}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each TOKEN_ROWS as row (row.token)}
				<tr class="border-b border-border/50">
					<td class="px-3 py-2">
						<code
							class="rounded bg-[light-dark(#EBEBED,#2C2C2C)] px-1 py-0.5 text-site-caption text-foreground"
						>
							{row.token}
						</code>
					</td>
					<td class="px-3 py-2 text-muted-foreground">{row.applies}</td>
					<td class="px-3 py-2 text-foreground whitespace-nowrap">{row.def}</td>
					<td class="px-3 py-2 text-foreground whitespace-nowrap">{row.compact}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</ScrollArea>
