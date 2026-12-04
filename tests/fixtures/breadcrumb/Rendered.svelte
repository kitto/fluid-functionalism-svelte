<script lang="ts">
	import {
		Breadcrumb,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
	} from '#lib/components/ui/breadcrumb/index.js';
</script>

<Breadcrumb>
	<BreadcrumbList>
		<BreadcrumbItem>
			<BreadcrumbLink render="span" data-testid="tag">Docs</BreadcrumbLink>
		</BreadcrumbItem>
		<BreadcrumbItem>
			<BreadcrumbLink href="#button" data-testid="snippet">
				{#snippet render({ children, ...props })}
					<a {...props} data-framework="">{@render children?.()}</a>
				{/snippet}
				Button
			</BreadcrumbLink>
		</BreadcrumbItem>
		<BreadcrumbItem>
			<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
		</BreadcrumbItem>
	</BreadcrumbList>
</Breadcrumb>
