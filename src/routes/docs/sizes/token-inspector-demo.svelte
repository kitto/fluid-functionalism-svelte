<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/page.tsx @ 033f95e7 (TokenInspectorDemo, tokenReadout) -->
<script lang="ts">
	// Token inspector — the reference table, measured live.
	import { Plus } from '@lucide/svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { SizeProvider, sizeMap, typeScale, type SizeVariant } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
	} from '#lib/components/ui/select/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { CheckboxGroup, CheckboxItem } from '#lib/components/ui/checkbox-group/index.js';
	import InspectOverlay from '#lib/docs/inspect-overlay.svelte';
	import type { InspectRaw } from '#lib/docs/inspect-overlay.js';
	import { SORT_OPTIONS } from './sort-options.js';

	/** Maps an inspected element's raw measurements to the ladder tokens they
	 *  came from, resolved for the active step — the inspector's tooltip shows
	 *  the token table, not generic CSS. */
	function tokenReadout(raw: InspectRaw, step: SizeVariant) {
		const t = sizeMap[step];
		// ±1px so fractional browser zoom doesn't knock measurements off their
		// token match.
		const eq = (a: number, b: number) => Math.abs(a - b) < 1;
		const px = step === 'default' ? 12 : 10;
		const itemPx = step === 'default' ? 8 : 6;
		const gap = step === 'default' ? 8 : 4;
		const text = typeScale.body[step];

		const rows: Array<[string, string]> = [];
		if (eq(raw.height, t.controlHeight)) rows.push(['control', `${t.controlHeight}px`]);
		if (eq(raw.width, t.icon) && eq(raw.height, t.icon)) rows.push(['icon', `${t.icon}px`]);
		if (raw.fontSize !== null && eq(raw.fontSize, text)) rows.push(['text', `${text}px`]);
		if (eq(raw.pl, px) || eq(raw.pr, px)) rows.push(['px', `${px}px`]);
		else if (eq(raw.pl, itemPx) || eq(raw.pr, itemPx)) rows.push(['itemPx', `${itemPx}px`]);
		if (eq(raw.gap, gap)) rows.push(['gap', `${gap}px`]);
		return rows;
	}

	let step = $state<SizeVariant>('default');
	let sort = $state('updated');
	const checked = new SvelteSet([0]);
	const shape = useShape();
	let frameEl = $state<HTMLDivElement | null>(null);
	let contentEl = $state<HTMLDivElement | null>(null);
</script>

<!-- A stripped-down preview frame: no Preview/Code tabs, no Inspect
     switch — the overlay is permanently on and the header holds the step
     toggle instead. The header keeps z-[70] so it sits above the overlay's
     crosshair layer (z-[60], raised to clear z-50 popups) and stays
     clickable while the content is frozen — same ladder as ComponentPreview.
     Keys typed in here reach the component, not the site's shortcuts. -->
<div
	bind:this={frameEl}
	data-keyboard-scope=""
	class="relative flex flex-col w-full border border-border/60 {shape.container}"
>
	<div
		class="relative z-[70] flex items-center px-3 py-3 min-h-[52px] border-b border-border/60 bg-background"
		style:border-top-left-radius="inherit"
		style:border-top-right-radius="inherit"
	>
		<Tabs
			selectedIndex={step === 'default' ? 0 : 1}
			onSelect={(i) => (step = i === 0 ? 'default' : 'compact')}
		>
			<TabsItem index={0} label="Default" />
			<TabsItem index={1} label="Compact" />
		</Tabs>
	</div>
	<div
		class="overflow-hidden"
		style:border-bottom-left-radius="inherit"
		style:border-bottom-right-radius="inherit"
	>
		<div
			bind:this={contentEl}
			class="relative flex items-center justify-center min-h-[200px] bg-background px-8 py-12"
		>
			<SizeProvider size={step}>
				<div class="flex flex-col items-start gap-4">
					<div class={cn('flex flex-wrap items-center', sizeMap[step].gap)}>
						<Button leadingIcon={Plus}>New project</Button>
						<Select value={sort} onValueChange={(v) => (sort = v as string)}>
							<SelectTrigger placeholder="Sort by" />
							<SelectContent>
								{#each SORT_OPTIONS as o, i (o.value)}
									<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
								{/each}
							</SelectContent>
						</Select>
					</div>
					<CheckboxGroup checkedIndices={checked} class="w-44">
						{#each ['Design', 'Engineering'] as label, i (label)}
							<CheckboxItem
								index={i}
								{label}
								checked={checked.has(i)}
								onToggle={() => {
									if (checked.has(i)) checked.delete(i);
									else checked.add(i);
								}}
							/>
						{/each}
					</CheckboxGroup>
				</div>
			</SizeProvider>
		</div>
	</div>
	<InspectOverlay frame={() => frameEl} content={() => contentEl}>
		{#snippet renderTooltip(raw)}
			{@const rows = tokenReadout(raw, step)}
			<div class="font-mono text-[11px] leading-4 normal-case tracking-normal">
				{#if rows.length > 0}
					{#each rows as [token, value] (token)}
						<div>
							<span style:font-variation-settings={fontWeights.semibold}>{token}</span>
							{value}
						</div>
					{/each}
				{:else}
					<div>
						outside the ladder · {Math.round(raw.width)} × {Math.round(raw.height)}
					</div>
				{/if}
			</div>
		{/snippet}
	</InspectOverlay>
</div>
