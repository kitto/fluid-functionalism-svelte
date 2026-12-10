<!-- Ported from mickadesign/fluid-functionalism lib/docs/settings-toast.tsx @ d26eb157 (SuccessToast) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';

	let { message }: { message: string } = $props();
	const shapeClasses = useShape();
	const icons = useIcons();
	const CheckIcon = $derived(icons.check);
</script>

<div
	class={cn(
		'mx-auto flex h-9 w-max items-center gap-2 bg-foreground px-3 text-site-body text-background',
		shapeClasses.bg,
	)}
	style:font-variation-settings={fontWeights.normal}
>
	<span
		aria-hidden="true"
		class={cn(
			'inline-flex h-[18px] w-[18px] items-center justify-center bg-background/15 text-background',
			shapeClasses.bg,
		)}
	>
		<CheckIcon size={12} strokeWidth={2.5} />
	</span>
	<span class="[text-box:trim-both_cap_alphabetic]">{message}</span>
</div>
