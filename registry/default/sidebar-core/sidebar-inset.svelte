<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (SidebarInset) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import type { SidebarInsetProps } from './sidebar-core.svelte.js';

	let { class: className, children, ref = $bindable(null), ...props }: SidebarInsetProps = $props();
	const shape = useShape();
</script>

<main
	bind:this={ref}
	data-slot="sidebar-inset"
	class={cn(
		'relative flex min-h-0 w-full min-w-0 flex-1 flex-col bg-background',
		'peer-data-[variant=inset]:m-2 peer-data-[variant=inset]:peer-data-[side=left]:ml-0 peer-data-[variant=inset]:peer-data-[side=right]:mr-0',
		// With the rail collapsed away, restore the sidebar-side margin so
		// the card keeps symmetric insets.
		'peer-data-[variant=inset]:peer-data-[state=collapsed]:peer-data-[side=left]:ml-2 peer-data-[variant=inset]:peer-data-[state=collapsed]:peer-data-[side=right]:mr-2',
		'transition-[margin] duration-80',
		// Container radius follows the shape system (literal classes so
		// Tailwind's scanner emits both).
		{
			pill: 'peer-data-[variant=inset]:rounded-3xl',
			rounded: 'peer-data-[variant=inset]:rounded-xl',
			sharp: 'peer-data-[variant=inset]:rounded-[1px]',
		}[shape.variant],
		'peer-data-[variant=inset]:bg-surface-2 peer-data-[variant=inset]:shadow-surface-2',
		className,
	)}
	{...props}
>
	{@render children?.()}
</main>
