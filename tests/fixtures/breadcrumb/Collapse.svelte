<script lang="ts">
	import {
		Breadcrumb,
		BreadcrumbButton,
		BreadcrumbEllipsis,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
		useBreadcrumbCollapse,
	} from '#lib/components/ui/breadcrumb/index.js';

	let { width }: { width: number } = $props();
	const STEPS = ['Home', 'Projects', 'Website', 'Design', 'Drafts'];
	const collapse = useBreadcrumbCollapse(() => ({ count: STEPS.length + 1 }));
	const shown = $derived(STEPS.filter((_, i) => i === 0 || i > collapse.hidden));
</script>

<div style="width: {width}px" data-testid="frame">
	<Breadcrumb>
		<BreadcrumbList {@attach collapse.listRef}>
			{#each shown as label, i (label)}
				<BreadcrumbItem>
					<BreadcrumbLink href="#{label}">{label}</BreadcrumbLink>
				</BreadcrumbItem>
				{#if i === 0 && collapse.hidden > 0}
					<BreadcrumbItem>
						<BreadcrumbButton><BreadcrumbEllipsis /></BreadcrumbButton>
					</BreadcrumbItem>
				{/if}
			{/each}
			<BreadcrumbItem>
				<BreadcrumbPage>Roadmap.md</BreadcrumbPage>
			</BreadcrumbItem>
		</BreadcrumbList>
	</Breadcrumb>
</div>
<output data-testid="hidden">{collapse.hidden}</output>
