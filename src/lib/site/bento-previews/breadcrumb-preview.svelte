<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (BreadcrumbPreview) -->
<script lang="ts">
	import {
		Breadcrumb,
		BreadcrumbButton,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
		useBreadcrumbCollapse,
	} from '#lib/components/ui/breadcrumb/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { BREADCRUMB_MENU_CLASS } from '#lib/docs/playgrounds/breadcrumb.js';
	import EllipsisMenu from '#lib/docs/playgrounds/ellipsis-menu.svelte';

	const BREADCRUMB_STEPS = ['Home', 'Projects', 'Website', 'Design'];
	const BREADCRUMB_SECTIONS = ['Drafts', 'Published', 'Archive'];

	/** The trail fits its tile: middle steps fold behind the ellipsis as the
	 *  tile narrows, and the last step opens a menu on hover. */
	let section = $state(0);
	const collapse = useBreadcrumbCollapse(() => ({ count: BREADCRUMB_STEPS.length + 2 }));
	const shown = $derived(BREADCRUMB_STEPS.filter((_, i) => i === 0 || i > collapse.hidden));
	const stay = (e: MouseEvent) => e.preventDefault();
</script>

<div class="w-full max-w-[420px]">
	<Breadcrumb>
		<BreadcrumbList {@attach collapse.listRef} class="justify-center">
			{#each shown as label, i (label)}
				<BreadcrumbItem>
					<BreadcrumbLink href="#" onclick={stay}>{label}</BreadcrumbLink>
				</BreadcrumbItem>
				{#if i === 0 && collapse.hidden > 0}
					<BreadcrumbItem>
						<EllipsisMenu hidden={BREADCRUMB_STEPS.slice(1, collapse.hidden + 1)} />
					</BreadcrumbItem>
				{/if}
			{/each}
			<BreadcrumbItem>
				<DropdownMenu>
					<DropdownTrigger openOnHover>
						{#snippet render(props)}
							<BreadcrumbButton {...props}>{BREADCRUMB_SECTIONS[section]}</BreadcrumbButton>
						{/snippet}
					</DropdownTrigger>
					<DropdownContent checkedIndex={section} class={BREADCRUMB_MENU_CLASS}>
						{#each BREADCRUMB_SECTIONS as label, i (label)}
							<MenuItem index={i} {label} checked={section === i} onSelect={() => (section = i)} />
						{/each}
					</DropdownContent>
				</DropdownMenu>
			</BreadcrumbItem>
			<BreadcrumbItem>
				<BreadcrumbPage>Roadmap.md</BreadcrumbPage>
			</BreadcrumbItem>
		</BreadcrumbList>
	</Breadcrumb>
</div>
