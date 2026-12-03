<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ 6c7bfa59 (DialogFooter) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	let { class: className, children, ...props }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div class={cn('flex justify-end gap-2 mt-6', className)} {...props}>
	{@render children?.()}
</div>
