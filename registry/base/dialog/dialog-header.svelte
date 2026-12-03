<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ 6c7bfa59 (DialogHeader) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	let { class: className, children, ...props }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div class={cn('flex flex-col gap-1.5 mb-4', className)} {...props}>
	{@render children?.()}
</div>
