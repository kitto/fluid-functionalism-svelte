<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SkillRules) -->
<script lang="ts" module>
	// ── The skill's rules ─────────────────────────────────────

	// What the set and its skill give you, one short line each.
	const SKILL_PRACTICES: { icon: string; title: string }[] = [
		{ icon: 'pencil', title: 'New icons match the old ones' },
		{ icon: 'scaling', title: 'Crisp at any size' },
		{ icon: 'rocket', title: 'Works with any agent' },
		{ icon: 'sliders-horizontal', title: 'Any stroke from 1 to 2px' },
		{ icon: 'shapes', title: 'Sharp, rounded, pill library' },
		{ icon: 'refresh', title: 'Free skill and library updates' },
	];
</script>

<script lang="ts">
	/** What the set and its skill give you, six cards on the library's Card. */
	import {
		Card,
		CardGroup,
		CardHeader,
		CardMedia,
		CardTitle,
	} from '#lib/components/ui/card/index.js';
	import { useAllIcons } from './sections.svelte.js';

	const icons = useAllIcons();
	// The library's own Card, as a separated, outlined grid: 2 or 3 columns
	// by the width the section has, 1 on a phone, where two would break
	// every title over two lines (CardGroup takes a column count, not
	// breakpoints).
	let ref = $state<HTMLDivElement | null>(null);
	let columns = $state(3);
	$effect(() => {
		const el = ref;
		if (!el) return;
		const observer = new ResizeObserver(([entry]) => {
			const w = entry.contentRect.width;
			columns = w < 560 ? 1 : w < 896 ? 2 : 3;
		});
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<div bind:this={ref} class="md:col-span-2">
	<CardGroup {columns} border="outlined" separated orientation="inline">
		{#each SKILL_PRACTICES as { icon, title } (title)}
			<!-- A row each: the rule's icon and its name, no description. -->
			<Card>
				<CardMedia icon={icons[icon]} accent />
				<CardHeader>
					<CardTitle>{title}</CardTitle>
				</CardHeader>
			</Card>
		{/each}
	</CardGroup>
</div>
