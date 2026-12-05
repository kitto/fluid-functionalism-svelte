<!-- Ported from mickadesign/fluid-functionalism registry/default/context-menu.tsx @ 033f95e7 (ContextMenuTrigger) -->
<script lang="ts">
	/** The area a right-click opens the menu in. From the keyboard, Shift +
	 *  F10 or the Menu key opens it under the focused element. */
	import {
		EDITABLE,
		useContextMenuContext,
		type ContextMenuTriggerProps,
		type ContextMenuTriggerRenderProps,
	} from './context-menu.svelte.js';

	let {
		render,
		filter,
		disabled = false,
		children,
		class: className,
		oncontextmenu,
		onkeydown,
		...props
	}: ContextMenuTriggerProps = $props();

	const ctx = useContextMenuContext();
	const id = $props.id();
	// Set while this area's menu is open, to style what was right-clicked
	// (the pointer has left it for the menu, so :hover no longer holds).
	const openProps = $derived<{ 'data-open'?: '' }>(ctx.openId === id ? { 'data-open': '' } : {});

	const opens = (target: EventTarget | null, defaultPrevented: boolean) =>
		!disabled &&
		!defaultPrevented &&
		target instanceof Element &&
		!target.closest(EDITABLE) &&
		(!filter || filter(target));

	const handleContextMenu = (e: MouseEvent & { currentTarget: EventTarget & HTMLElement }) => {
		oncontextmenu?.(e);
		// A nested menu that already opened claims the click.
		if (!opens(e.target, e.defaultPrevented)) return;
		e.preventDefault();
		ctx.open({ x: e.clientX, y: e.clientY }, e.currentTarget, id);
	};

	const handleKeyDown = (e: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) => {
		onkeydown?.(e);
		const menuKey = e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10');
		if (!menuKey || !opens(e.target, e.defaultPrevented)) return;
		e.preventDefault();
		const rect = (e.target as Element).getBoundingClientRect();
		ctx.open({ x: rect.left + 8, y: rect.bottom }, e.currentTarget, id);
	};

	const renderProps = $derived<ContextMenuTriggerRenderProps>({
		...props,
		...openProps,
		class: className,
		oncontextmenu: handleContextMenu,
		onkeydown: handleKeyDown,
	});
</script>

{#if render}
	{@render render(renderProps)}
{:else}
	<div
		data-slot="context-menu-trigger"
		class={className}
		oncontextmenu={handleContextMenu}
		onkeydown={handleKeyDown}
		{...props}
		{...openProps}
	>
		{@render children?.()}
	</div>
{/if}
