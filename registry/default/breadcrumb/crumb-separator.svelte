<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ d26eb157 (CrumbSeparator, internal) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useSeparator } from './breadcrumb.svelte.js';

	// A crumb's trailing separator, inside the crumb so the hover covers it and
	// crumbs sit flush. Hidden on the last item of the list. On a crumb that
	// opens a menu, the default chevron turns to point down on hover, on
	// keyboard focus, and while the menu is open (Radix data-state,
	// Base UI data-popup-open).
	const separator = useSeparator();
	const custom = $derived(separator());
	const icons = useIcons();
	const sizeClasses = useSize();
	const ChevronRight = $derived(icons['chevron-right']);
	const isDefault = $derived(custom === undefined);
</script>

{#if custom !== null}
	<span
		aria-hidden="true"
		data-slot="breadcrumb-separator"
		class={cn(
			'inline-flex select-none items-center justify-center text-muted-foreground',
			'[li:last-child_&]:hidden',
			sizeClasses.variant === 'compact' ? '[&>svg]:!size-3' : '[&>svg]:!size-3.5',
			isDefault &&
				'transition-transform duration-150 ease-out motion-reduce:transition-none [[aria-haspopup][data-state=open]>&]:rotate-90 [[aria-haspopup][data-popup-open]>&]:rotate-90',
			// A step that opens a menu shows it already on hover and keyboard
			// focus: the chevron turns down to say "this opens", while a plain
			// link's chevron stays put.
			isDefault &&
				'[[aria-haspopup][data-fluid-hover-active]>&]:rotate-90 [[aria-haspopup]:focus-visible>&]:rotate-90',
		)}
		>{#if custom === undefined}<ChevronRight
				size={sizeClasses.icon - 2}
			/>{:else if typeof custom === 'string'}{custom}{:else}{@render custom()}{/if}</span
	>
{/if}
