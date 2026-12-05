<!-- Ported from mickadesign/fluid-functionalism lib/docs/heading-font.tsx @ 6c7bfa59 (HeadingWeightSelect) -->
<script lang="ts">
	/**
	 * Docs-site-only: the custom family's heading weight, Auto (the role
	 * weights) or any weight the family has. Renders nothing unless a custom
	 * family is the heading font.
	 */
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
	} from '#lib/components/ui/select/index.js';
	import { WEIGHT_NAMES, googleFontWeights } from './google-fonts.js';
	import { useHeadingFont } from './heading-font.svelte.js';

	let { triggerClassName }: { triggerClassName?: string } = $props();

	/** "Auto" in the weight select: the role weights. */
	const AUTO_WEIGHT = 'auto';

	const ctx = useHeadingFont();
	const weights = $derived(ctx.custom ? googleFontWeights(ctx.custom) : []);
</script>

{#if ctx.font === 'custom' && ctx.custom}
	<Select
		value={ctx.weight === null ? AUTO_WEIGHT : String(ctx.weight)}
		onValueChange={(v) => ctx.setWeight(v === AUTO_WEIGHT ? null : Number(v))}
	>
		<SelectTrigger variant="borderless" class={triggerClassName} aria-label="Heading weight" />
		<SelectContent>
			<SelectItem value={AUTO_WEIGHT} index={0}>Auto</SelectItem>
			{#each weights as w, i (w)}
				<SelectItem value={String(w)} index={i + 1}>
					{`${WEIGHT_NAMES[w] ?? 'Weight'} ${w}`}
				</SelectItem>
			{/each}
		</SelectContent>
	</Select>
{/if}
