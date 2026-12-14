<!-- Ported from mickadesign/fluid-functionalism app/docs/breadcrumb/page.tsx @ d26eb157 (ExpandDemo) -->
<script lang="ts">
	import {
		Breadcrumb,
		BreadcrumbButton,
		BreadcrumbEllipsis,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
	} from '#lib/components/ui/breadcrumb/index.js';
	import { TRAIL, stay } from './demo.js';

	let expanded = $state(false);
	const shown = $derived(expanded ? TRAIL : [TRAIL[0], TRAIL[TRAIL.length - 1]]);
</script>

<div class="flex flex-col items-center gap-3">
	<Breadcrumb>
		<BreadcrumbList>
			{#each shown as label, i (label)}
				{#if !expanded && i === 1}
					<BreadcrumbItem>
						<BreadcrumbButton aria-label="Show full path" onclick={() => (expanded = true)}>
							<BreadcrumbEllipsis />
						</BreadcrumbButton>
					</BreadcrumbItem>
				{/if}
				<BreadcrumbItem>
					<BreadcrumbLink href="#" onclick={stay}>{label}</BreadcrumbLink>
				</BreadcrumbItem>
			{/each}
			<BreadcrumbItem>
				<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
			</BreadcrumbItem>
		</BreadcrumbList>
	</Breadcrumb>
	{#if expanded}
		<button
			type="button"
			class="text-[12px] text-muted-foreground underline underline-offset-2"
			onclick={() => (expanded = false)}
		>
			Collapse again
		</button>
	{/if}
</div>
