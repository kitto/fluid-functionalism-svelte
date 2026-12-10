<!-- Ported from mickadesign/fluid-functionalism app/docs/breadcrumb/page.tsx @ d26eb157 (the Components step of DropdownDemo and ClickDemo) -->
<script lang="ts">
	import { BreadcrumbButton } from '#lib/components/ui/breadcrumb/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { BREADCRUMB_MENU_CLASS, SECTIONS } from './demo.js';

	let { openOnHover = false }: { openOnHover?: boolean } = $props();
	let section = $state(0);
</script>

<DropdownMenu>
	<DropdownTrigger {openOnHover}>
		{#snippet render(props)}
			<BreadcrumbButton {...props}>
				{SECTIONS[section]}
			</BreadcrumbButton>
		{/snippet}
	</DropdownTrigger>
	<DropdownContent checkedIndex={section} class={BREADCRUMB_MENU_CLASS}>
		{#each SECTIONS as label, i (label)}
			<MenuItem index={i} {label} checked={section === i} onSelect={() => (section = i)} />
		{/each}
	</DropdownContent>
</DropdownMenu>
