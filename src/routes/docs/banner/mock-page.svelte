<!-- Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/banner.tsx @ d26eb157 (MockPage) -->
<script lang="ts" module>
	const ROW_WIDTHS = [92, 84, 88, 60, 95, 78, 86, 70, 50, 90, 82, 94, 66, 88, 74, 58];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children, class: className = 'h-[240px]' }: { children: Snippet; class?: string } =
		$props();
</script>

<div
	class={`flex w-full flex-col overflow-hidden rounded-xl border border-border/60 bg-background ${className}`}
>
	<div
		class="flex h-11 shrink-0 items-center gap-4 border-b border-border/60 px-4"
		aria-hidden="true"
	>
		<div class="size-5 rounded-md bg-muted"></div>
		<div class="flex items-center gap-3">
			<div class="h-2.5 w-10 rounded-full bg-muted"></div>
			<div class="h-2.5 w-12 rounded-full bg-muted"></div>
			<div class="h-2.5 w-9 rounded-full bg-muted"></div>
		</div>
		<div class="ml-auto size-6 rounded-full bg-muted"></div>
	</div>
	{@render children()}
	<div class="min-h-0 flex-1 overflow-y-auto">
		<div class="flex flex-col gap-3 p-5" aria-hidden="true">
			<div class="h-3 w-1/3 rounded-full bg-muted"></div>
			{#each ROW_WIDTHS as width, i (i)}
				<div class="h-2.5 rounded-full bg-muted" style:width="{width}%"></div>
			{/each}
		</div>
	</div>
</div>
