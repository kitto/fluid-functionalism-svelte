<!-- Ported from mickadesign/fluid-functionalism registry/default/context-menu.tsx @ 033f95e7 (ContextMenu) -->
<script lang="ts">
	import { DropdownMenu, DropdownTrigger } from '#lib/components/ui/dropdown/index.js';
	import {
		setContextMenuContext,
		type ContextMenuProps,
		type Point,
	} from './context-menu.svelte.js';

	let { children, onOpenChange, disabled = false, size }: ContextMenuProps = $props();

	let open = $state(false);
	let point = $state<Point | null>(null);
	let triggerId = $state<string | null>(null);
	// Where focus was when the menu opened: it goes back there on close
	// rather than to the hidden trigger.
	let returnTo: HTMLElement | null = null;

	const change = (next: boolean) => {
		open = next;
		onOpenChange?.(next);
		if (next) return;
		const back = returnTo;
		returnTo = null;
		// After the menu has handed focus to its trigger.
		requestAnimationFrame(() => {
			const active = document.activeElement;
			if (!back?.isConnected) return;
			if (!active || active === document.body || active.hasAttribute('data-context-menu-anchor'))
				back.focus({ preventScroll: true });
		});
	};

	setContextMenuContext({
		get openId() {
			return open ? triggerId : null;
		},
		open: (at, from, id) => {
			if (disabled) return;
			const active = document.activeElement;
			returnTo = active instanceof HTMLElement && active !== document.body ? active : from;
			point = at;
			triggerId = id;
			change(true);
		},
	});

	// Svelte: moves the anchor to <body>, for upstream's createPortal.
	const toBody = (node: HTMLElement) => {
		document.body.appendChild(node);
		return () => node.remove();
	};
</script>

<DropdownMenu {open} onOpenChange={change} {size}>
	{@render children()}
	{#if point}
		<!-- Fixed to the page, outside any scaled or scrolled box, so the
		     menu opens exactly where the pointer was. -->
		<DropdownTrigger>
			{#snippet render(props)}
				<button
					{...props}
					type="button"
					tabindex={-1}
					aria-hidden="true"
					data-context-menu-anchor=""
					class="pointer-events-none fixed size-0 opacity-0"
					style:left="{point!.x}px"
					style:top="{point!.y}px"
					{@attach toBody}
				></button>
			{/snippet}
		</DropdownTrigger>
	{/if}
	<!-- The Dropdown shields the page while it is open, so what was
	     right-clicked stays the one thing marked. -->
</DropdownMenu>
