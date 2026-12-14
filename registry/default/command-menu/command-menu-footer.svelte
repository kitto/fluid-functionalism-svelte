<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ d26eb157 (CommandMenuFooter) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { CommandMenuHint } from './command-menu.svelte.js';

	export interface CommandMenuFooterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** Replaces the default hints. */
		hints?: readonly CommandMenuHint[];
		/** Replaces the hints entirely with your own content. */
		children?: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { useCommandMenu, useCommandMenuDialog } from './command-menu.svelte.js';
	import CommandMenuShortcut from './command-menu-shortcut.svelte';

	// ---------------------------------------------------------------------------
	// CommandMenuFooter — the hint strip under the list: what the keys do here.
	// The default hints follow the menu (tabs add ← →, a dialog adds Esc).
	// ---------------------------------------------------------------------------

	let {
		hints,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CommandMenuFooterProps = $props();

	const ctx = useCommandMenu();
	const dialog = useCommandMenuDialog();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	// The Enter hint names the highlighted row, so it reads as the thing
	// Enter does ("Open Showcase") rather than a generic "Run". It rides
	// the highlight like a row does, and sits at the trailing edge so
	// its changing width never moves the other hints. No row, no hint.
	const row = $derived(ctx.activeIndex === null ? undefined : ctx.rows[ctx.activeIndex]);
	const action = $derived(hints ? null : row ? (row.action ?? row.label) : null);
	const resolved: readonly CommandMenuHint[] = $derived(
		hints ?? [
			{ label: 'Select', keys: ['up', 'down'] },
			...(ctx.tabsMounted ? [{ label: 'Tabs', keys: ['left', 'right'] }] : []),
			...(dialog ? [{ label: 'Close', keys: 'esc' }] : []),
		],
	);
</script>

<div
	bind:this={ref}
	data-slot="command-menu-footer"
	class={cn(
		'flex shrink-0 items-center overflow-hidden text-muted-foreground',
		compact ? 'h-8 gap-3 px-3' : 'h-10 gap-4 px-4',
		typeClass('caption', compact ? 'compact' : 'default'),
		className,
	)}
	{...props}
>
	{#if children}
		{@render children()}
	{:else}
		{#each resolved as hint (hint.label)}
			<span class="flex shrink-0 items-center gap-1.5">
				<span>{hint.label}</span>
				<CommandMenuShortcut keys={hint.keys} class="ml-0" />
			</span>
		{/each}
		{#if action !== null}
			<span
				data-slot="command-menu-footer-action"
				class="ml-auto flex min-w-0 items-center gap-1.5 text-foreground"
			>
				<span class="truncate">{action}</span>
				<CommandMenuShortcut keys="enter" class="ml-0" />
			</span>
		{/if}
	{/if}
</div>
