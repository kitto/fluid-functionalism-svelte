<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SkillName) -->
<script lang="ts">
	/** The command in the text's own font, in the app's accent, its slash fainter. `wrap`
	 *  lets the name break at its hyphens: for a headline, where its one line
	 *  would be wider than a phone. */
	import { cn } from '#lib/utils.js';
	import { SKILL } from './sections.svelte.js';

	let { wrap = false }: { wrap?: boolean } = $props();
</script>

<span class={cn(!wrap && 'whitespace-nowrap')} style:color="var(--fluid-accent, #6B97FF)"
	><span class="opacity-50">{SKILL[0]}</span>{SKILL.slice(1)}</span
>
