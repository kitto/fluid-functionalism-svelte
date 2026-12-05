<!-- Ported from mickadesign/fluid-functionalism app/docs/breadcrumb/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section waits for the playgrounds
	// (not in version 1).
	import { Home, Folder, Globe, Palette, FileText } from '@lucide/svelte';
	import {
		Breadcrumb,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
	} from '#lib/components/ui/breadcrumb/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/breadcrumb.js';
	import EllipsisMenu from '#lib/docs/playgrounds/ellipsis-menu.svelte';
	import SectionMenu from './section-menu.svelte';
	import OverflowDemo from './overflow-demo.svelte';
	import ExpandDemo from './expand-demo.svelte';
	import { HIDDEN, stay } from './demo.js';
	import {
		basicCode,
		iconsCode,
		longCode,
		dropdownCode,
		clickCode,
		collapsedCode,
		overflowCode,
		expandCode,
		separatorCode,
		linkCode,
	} from './code.js';
</script>

<svelte:head>
	<title>Breadcrumb · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet simpleTrail()}
	<Breadcrumb>
		<BreadcrumbList>
			<BreadcrumbItem>
				<BreadcrumbLink href="#" onclick={stay}>Home</BreadcrumbLink>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbLink href="#" onclick={stay}>Docs</BreadcrumbLink>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
			</BreadcrumbItem>
		</BreadcrumbList>
	</Breadcrumb>
{/snippet}

<DocPage
	title="Breadcrumb"
	slug="breadcrumb"
	description="A trail of links to the current page: one fluid hover across every crumb, icons, a Dropdown on a step, and a collapsed middle."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			{@render simpleTrail()}
		</ComponentPreview>
	</DocSection>

	<DocSection title="With icons">
		<ComponentPreview code={iconsCode}>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay} aria-label="Home">
							<Home />
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay} label="Projects">
							<Folder />
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay} label="Website">
							<Globe />
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay} label="Design">
							<Palette />
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage label="Roadmap.md">
							<FileText />
						</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Long step name">
		<ComponentPreview code={longCode}>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Home</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>
							Quarterly revenue by region and product line, 2026
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage>Summary</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Dropdown on a step">
		<ComponentPreview code={dropdownCode}>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Home</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<SectionMenu openOnHover />
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<!-- One trail where both menus open on click: the ellipsis (with its
	     hidden-step tooltip) and the Components step. -->
	<DocSection title="Open on click">
		<ComponentPreview code={clickCode}>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Home</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<EllipsisMenu hidden={HIDDEN} openOnHover={false} />
					</BreadcrumbItem>
					<BreadcrumbItem>
						<SectionMenu />
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Collapsed">
		<ComponentPreview code={collapsedCode}>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Home</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<EllipsisMenu hidden={HIDDEN} />
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Components</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Collapse on overflow">
		<ComponentPreview code={overflowCode}>
			<OverflowDemo />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Expand in place">
		<ComponentPreview code={expandCode}>
			<ExpandDemo />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Custom separator">
		<ComponentPreview code={separatorCode}>
			<Breadcrumb separator="/">
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Home</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>Docs</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Framework links">
		<ComponentPreview code={linkCode}>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink href="/docs/button" onclick={stay}>Button</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbLink href="/docs/dropdown" onclick={stay}>
							{#snippet render({ children, ...props })}
								<a {...props} data-sveltekit-preload-data="hover">{@render children?.()}</a>
							{/snippet}
							Dropdown
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbItem>
						<BreadcrumbPage>Breadcrumb</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable groups={apiReference} />
	</DocSection>
</DocPage>
