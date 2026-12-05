<!-- Ported from mickadesign/fluid-functionalism lib/docs/undo-toast.tsx @ 6c7bfa59 (UndoToast) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';
	import { useIsMac } from '#lib/components/ui/command-menu/index.js';

	let { message, onUndo }: { message: string; onUndo: () => void } = $props();
	const shape = useShape();
	const size = useSize();
	const mac = $derived.by(useIsMac());
</script>

<div
	role="status"
	class={cn(
		'mx-auto flex h-9 w-max items-center gap-3 bg-foreground pl-3 pr-1 text-background',
		typeClass('body', size.variant),
		shape.bg,
	)}
	style:font-variation-settings={fontWeights.normal}
>
	<span class="[text-box:trim-both_cap_alphabetic]">{message}</span>
	<button
		type="button"
		onclick={onUndo}
		class={cn(
			'inline-flex h-7 cursor-pointer items-center gap-1.5 px-2 text-background outline-none transition-colors duration-80 hover:bg-background/15 focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			shape.input,
		)}
		style:font-variation-settings={fontWeights.semibold}
	>
		Undo
		<KeyCaps keys={mac ? ['⌘', 'Z'] : ['Ctrl', 'Z']} tone="inverted" />
	</button>
</div>
