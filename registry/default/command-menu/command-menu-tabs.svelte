<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenuTabs) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { CommandMenuTab } from './command-menu.svelte.js';

	export interface CommandMenuTabsProps extends Omit<
		HTMLAttributes<HTMLDivElement>,
		'onselect' | 'children'
	> {
		tabs: readonly CommandMenuTab[];
		value: string;
		onValueChange: (value: string) => void;
		/** Sits at the trailing edge of the tab row, hugging its content: a
		 *  CommandMenuFilters, a Button. The tabs take the room that is left. */
		children?: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { useCommandMenu } from './command-menu.svelte.js';
	import TabsRow from './command-menu-tabs-row.svelte';

	// ---------------------------------------------------------------------------
	// CommandMenuTabs — tabs under the field. The tabs are state you own:
	// derive `items` from the value so the list follows.
	// ---------------------------------------------------------------------------

	let {
		tabs,
		value,
		onValueChange,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CommandMenuTabsProps = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const { tabsRef, setTabsMounted } = useCommandMenu();
	const selectedIndex = $derived(
		Math.max(
			0,
			tabs.findIndex((tab) => tab.value === value),
		),
	);

	// The field reads the latest tabs and value from the ref on each ← / →,
	// so nothing re-renders on registration but the footer's hint. A layout
	// effect, not a render-phase write: on a keyed remount the outgoing
	// instance's cleanup runs before the incoming one's effect, so the ref
	// is never left empty while the footer still announces the tabs.
	// Svelte: an incoming instance can register before the outgoing one's cleanup runs (see
	// PORTING.md, "Effect order"), so the cleanup clears only the handle it set.
	$effect.pre(() => {
		const handle = { tabs, value, onValueChange };
		tabsRef.current = handle;
		return () => {
			if (tabsRef.current === handle) tabsRef.current = null;
		};
	});
	$effect(() => {
		setTabsMounted(true);
		return () => setTabsMounted(false);
	});
</script>

<div
	bind:this={ref}
	data-slot="command-menu-tabs"
	class={cn(
		'flex shrink-0 items-center',
		compact ? 'gap-1 px-2 pb-1.5' : 'gap-2 px-2.5 pb-2',
		className,
	)}
	{...props}
>
	<!-- A pointer pick must not take focus from the field (the tabs are
	     buttons); keyboard users still reach them with Tab. No overflow
	     clip here: Tabs scrolls itself and keeps 4px of room around
	     the tabs for the 2px-outset focus ring, which a second scroll
	     container this tight would crop. -->
	<div
		role="presentation"
		onmousedown={(e) => e.preventDefault()}
		class="flex min-w-0 flex-1 items-center"
	>
		<Tabs
			size="compact"
			{selectedIndex}
			onSelect={(index) => {
				const tab = tabs[index];
				if (tab) onValueChange(tab.value);
			}}
			aria-label="Filter results"
		>
			{#each tabs as tab, index (tab.value)}
				<TabsItem {index} label={tab.label} icon={tab.icon} />
			{/each}
		</Tabs>
	</div>
	{#if children}
		<TabsRow>
			<div class="ml-auto flex shrink-0 items-center">{@render children()}</div>
		</TabsRow>
	{/if}
</div>
