<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (the badge cells) -->
<!-- Svelte: the JSX the demos' columns return, as snippets the columns hand to renderSnippet. -->
<script lang="ts" module>
	import { Badge, type BadgeColor } from '#lib/components/ui/badge/index.js';

	export { badgeCell };
</script>

{#snippet badgeCell({ text, color }: { text: string; color: BadgeColor })}
	<span class="flex h-[1lh] items-center">
		<Badge variant="ghost" {color}>
			{text}
		</Badge>
	</span>
{/snippet}
