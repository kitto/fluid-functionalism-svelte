<!-- Ported from mickadesign/fluid-functionalism registry/default/input-group.tsx @ 6c7bfa59 (InputGroup) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { setInputGroupContext, type InputGroupProps } from './input-group.js';

	let {
		children,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: InputGroupProps = $props();

	let containerRef = $state<HTMLDivElement | null>(null);

	const hover = useFluidHover(() => containerRef);

	setInputGroupContext({
		registerItem: (index, element) => hover.registerItem(index, element),
		get activeIndex() {
			return hover.activeIndex;
		},
	});

	function attachContainer(node: HTMLDivElement) {
		containerRef = node;
		ref = node;
		return () => {
			if (containerRef === node) containerRef = null;
			if (ref === node) ref = null;
		};
	}
</script>

{#snippet group()}
	<!-- `relative` makes this div the fields' offsetParent — the fluid hover
	     hook measures items via offsetTop and compares against
	     container-relative mouse coords, so the two coordinate spaces must
	     share this origin (same as every other fluid hover consumer). -->
	<div
		{@attach attachContainer}
		onmouseenter={hover.handlers.onmouseenter}
		onmousemove={hover.handlers.onmousemove}
		onmouseleave={hover.handlers.onmouseleave}
		class={cn('relative flex flex-col gap-3 w-72 max-w-full', className)}
		{...props}
	>
		{@render children()}
	</div>
{/snippet}

<!-- A size prop pins every field in the group to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render group()}</SizeProvider>
{:else}
	{@render group()}
{/if}
