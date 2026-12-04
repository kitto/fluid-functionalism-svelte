<script lang="ts">
	import { Folder } from '@lucide/svelte';
	import {
		Breadcrumb,
		BreadcrumbButton,
		BreadcrumbEllipsis,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
		type BreadcrumbProps,
	} from '#lib/components/ui/breadcrumb/index.js';

	let {
		separator,
		ellipsisLabel,
		long = false,
		linkRef = $bindable(null),
	}: {
		separator?: BreadcrumbProps['separator'];
		ellipsisLabel?: string;
		long?: boolean;
		linkRef?: HTMLElement | null;
	} = $props();
</script>

<div style="width: 640px">
	<Breadcrumb {separator}>
		<BreadcrumbList>
			<BreadcrumbItem>
				<BreadcrumbLink href="#home" bind:ref={linkRef}>Home</BreadcrumbLink>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbButton {...ellipsisLabel ? { 'aria-label': ellipsisLabel } : {}}
					><BreadcrumbEllipsis /></BreadcrumbButton
				>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbLink href="#projects" data-testid="mixed"><Folder />Projects</BreadcrumbLink>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbLink href="#website" label="Website" data-testid="labelled"
					><Folder /></BreadcrumbLink
				>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbLink href="#report" data-testid="long"
					>{long ? 'Quarterly revenue by region and product line, 2026' : 'Report'}</BreadcrumbLink
				>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbPage>Roadmap.md</BreadcrumbPage>
			</BreadcrumbItem>
		</BreadcrumbList>
	</Breadcrumb>
</div>
