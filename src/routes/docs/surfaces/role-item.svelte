<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ d26eb157 (RoleItem) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons, type IconComponent } from '#lib/icon-context/index.js';
	import { useDropdown } from '#lib/components/ui/dropdown/index.js';
	import {
		useFluidHoverSelect,
		useRegisterFluidHoverItem,
	} from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		icon: Icon,
		label,
		description,
		checked,
	}: {
		index: number;
		icon: IconComponent;
		label: string;
		description: string;
		checked: boolean;
	} = $props();

	let ref = $state<HTMLDivElement | null>(null);
	const dropdown = useDropdown();
	const shape = useShape();
	const icons = useIcons();
	const CheckIcon = $derived(icons.check);

	useRegisterFluidHoverItem(
		() => dropdown.registerItem,
		() => index,
		() => ref,
	);

	const isActive = $derived(useFluidHoverSelect(dropdown.activeStore, (i) => i === index)());
	const highlighted = $derived(isActive || checked);
</script>

<div
	bind:this={ref}
	data-fluid-hover-index={index}
	role="menuitemradio"
	aria-checked={checked}
	aria-label={label}
	tabindex={index === (dropdown.checkedIndex ?? 0) ? 0 : -1}
	class={cn(
		'relative z-10 flex items-start gap-3 px-3 py-2.5 cursor-pointer outline-none transition-colors duration-80',
		shape.item,
	)}
>
	<Icon
		size={18}
		strokeWidth={highlighted ? 2 : 1.5}
		class={cn(
			'shrink-0 mt-0.5 transition-[color,stroke-width] duration-80',
			highlighted ? 'text-foreground' : 'text-muted-foreground',
		)}
	/>
	<div class="flex flex-col gap-0.5 min-w-0 flex-1">
		<span
			class={cn(
				'text-site-body transition-colors duration-80',
				highlighted ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={checked ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
		<span class="text-site-caption text-muted-foreground">
			{description}
		</span>
	</div>
	{#if checked}
		<CheckIcon size={16} strokeWidth={2} class="text-foreground shrink-0 mt-0.5" />
	{/if}
</div>
