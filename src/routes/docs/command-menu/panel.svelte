<!-- Ported from mickadesign/fluid-functionalism app/docs/command-menu/page.tsx @ 033f95e7 (Panel) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Elevated } from '#lib/elevated/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { cn } from '#lib/utils.js';

	/** The inline frame every example sits in: a surface the rows size, up to
	 *  a cap the list scrolls past. */
	let { children, class: className }: { children: Snippet; class?: string } = $props();
	const shape = useShape();
</script>

<Elevated
	offset={2}
	shadowLevel={3}
	class={cn(
		'flex max-h-[360px] w-full max-w-[520px] flex-col overflow-hidden',
		shape.container,
		className,
	)}
>
	{@render children()}
</Elevated>
