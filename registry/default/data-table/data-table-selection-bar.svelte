<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (DataTableSelectionBar) -->
<script lang="ts" module>
	import type { Row, Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';
	import type { CommandMenuItemData } from '#lib/components/ui/command-menu/index.js';

	export interface DataTableSelectionBarProps<TData> {
		table: TanStackTable<TData>;
		/** The actions its menu lists, or a function that builds them from the
		 *  selected rows. Without any, the bar shows the count and the clear
		 *  button only. */
		actions?: CommandMenuItemData[] | ((rows: Row<TData>[]) => CommandMenuItemData[]);
		/** The combo that opens the actions while rows are selected. null binds
		 *  nothing. @default "mod+k" */
		shortcut?: string | null;
		/** The menu field's placeholder. @default "Act on 3 rows…" */
		placeholder?: string;
		/** Pins the bar to one step of the size ladder. */
		size?: SizeVariant;
		class?: string;
	}

	/** How far the bar floats above the table's bottom edge, or the window's. */
	const BAR_INSET = 20;
</script>

<script lang="ts" generics="TData">
	import type { Attachment } from 'svelte/attachments';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import { motion, presence, useReducedMotion } from '#lib/motion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import {
		CommandMenu,
		CommandMenuDialog,
		CommandMenuEmpty,
		CommandMenuFooter,
		CommandMenuInput,
		CommandMenuList,
		CommandMenuShortcut,
	} from '#lib/components/ui/command-menu/index.js';
	import {
		BAR_HIDDEN,
		BAR_SHOWN,
		selectedRows,
		selectionAnchors,
		type DataTableExtras,
	} from './data-table.svelte.js';
	import RollingCount from './rolling-count.svelte';

	/** A bar that floats over the table while rows are selected: how many, an
	 *  Actions button that opens a CommandMenu of what to do with them (⌘K),
	 *  and a button that clears the selection (Esc). It sits centered on the
	 *  table, near the window's bottom edge while the table runs past it, or
	 *  its own bottom edge once that's in view, and takes no room in the page. */
	let {
		table,
		actions,
		shortcut = 'mod+k',
		placeholder,
		size,
		class: className,
	}: DataTableSelectionBarProps<TData> = $props();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const shape = useShape();
	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const reduceMotion = useReducedMotion();
	const selected = $derived(selectedRows(table.getSelectedRowModel()));
	const count = $derived(selected.length);
	// The last count shown, so the bar keeps its number while it leaves.
	let lastShown = $state(0);
	const shown = $derived(count > 0 ? count : lastShown);
	$effect.pre(() => {
		if (count > 0) lastShown = count;
	});
	const items = $derived(typeof actions === 'function' ? actions(selected) : (actions ?? []));
	let menuOpen = $state(false);
	const getRoot = $derived((table as Partial<DataTableExtras>).getRootElement);
	// The menu hands focus back to what held it when it opened. That is the
	// Actions button only when it was pressed: from the keyboard (Enter or
	// Space on it), the button is the right place and its ring the right
	// mark. Otherwise (a pointer click, or ⌘K while the button still held
	// focus from an earlier click) the keys belong to the table, and the
	// ring lit on a button nobody went to. Focus goes to the table's row
	// instead (its tab stop, where Tab would enter), or nowhere.
	let actionsRef = $state<HTMLButtonElement | null>(null);
	let keyOpened = false;
	const settleFocus = () => {
		const button = actionsRef;
		if (keyOpened || !button) return;
		function redirect(e: Event) {
			// Only where focus first lands: later focus is the user's own.
			document.removeEventListener('focusin', redirect, { capture: true });
			if (e.target !== button) return;
			const row = getRoot?.()?.querySelector<HTMLElement>('tbody tr[tabindex="0"]');
			if (row) row.focus({ preventScroll: true });
			else (e.target as HTMLElement).blur();
		}
		// Focus comes back once the dialog has left (its exit animation).
		document.addEventListener('focusin', redirect, { capture: true });
		setTimeout(() => document.removeEventListener('focusin', redirect, { capture: true }), 1000);
	};
	const onMenuOpenChange = (next: boolean) => {
		// Opened by its shortcut, not by the button.
		if (next) keyOpened = false;
		else settleFocus();
		menuOpen = next;
	};

	// The portal needs document.body: false on the server and in hydration,
	// true once in the browser.
	let mounted = $state(false);
	$effect(() => {
		mounted = true;
	});
	// The bar is the table's: it shows while the table is on screen (64px of
	// it at least, the bar's own room). A selection made earlier, or one the
	// page starts with, otherwise left a bar floating at the window's bottom
	// for a table scrolled out of sight.
	let inView = $state(false);
	const any = $derived(count > 0);
	$effect(() => {
		const root = any ? getRoot?.() : null;
		if (!root) return;
		const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), {
			rootMargin: '0px 0px -64px 0px',
		});
		observer.observe(root);
		return () => {
			observer.disconnect();
			// Unknown again until the next selection's observer reports: the
			// table may have left the screen meanwhile, and the old answer
			// would flash the bar for it. This only runs when the selection
			// empties: `getRoot` is one function for the table's life (see
			// useDataTable).
			inView = false;
		};
	});
	const up = $derived(count > 0 && inView);

	// Placed by hand over the table (fixed, so it takes no room and needs no
	// particular parent), written straight to the element on scroll and
	// resize while the bar is up. Svelte: an attachment on the bar, for
	// upstream's layout effect on `up`.
	const placeBar: Attachment<HTMLDivElement> = (bar) => {
		let frame = 0;
		const place = () => {
			frame = 0;
			const root = getRoot?.();
			if (!root) return;
			// A table inside a layer above the page (a dialog, a full-window
			// preview) would hide the bar under that layer: the bar takes the
			// highest z-index among the table's ancestors, plus one.
			let lift = 0;
			for (let el = root.parentElement; el; el = el.parentElement) {
				const z = Number.parseInt(getComputedStyle(el).zIndex, 10);
				if (!Number.isNaN(z)) lift = Math.max(lift, z + 1);
			}
			// Only ever raised: below its own --z-sticky it would slip under the
			// page's sticky bars. Read on every placement, so a table lifted into
			// a layer while the bar is up follows it.
			bar.style.zIndex = '';
			const own = Number.parseInt(getComputedStyle(bar).zIndex, 10) || 0;
			if (lift > own) bar.style.zIndex = String(lift);
			const r = root.getBoundingClientRect();
			// Two places, and the browser holds the bar in each: while the
			// table runs past the window's bottom the bar is fixed there; once
			// the table's bottom is in view the bar sits on it in the page's own
			// coordinates and scrolls with the page. Kept fixed and moved to the
			// table's bottom on each scroll event, it trailed the scroll by a
			// frame and shook up and down. Only the hand-over between the two
			// (where both give the same spot) is placed from the scroll.
			const pinned = r.bottom > window.innerHeight;
			bar.style.position = pinned ? 'fixed' : 'absolute';
			bar.style.left = `${r.left + r.width / 2 + (pinned ? 0 : window.scrollX)}px`;
			bar.style.top = `${(pinned ? window.innerHeight : r.bottom + window.scrollY) - BAR_INSET}px`;
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(place);
		};
		place();
		window.addEventListener('scroll', schedule, { capture: true, passive: true });
		window.addEventListener('resize', schedule);
		const root = getRoot?.();
		const ro = root ? new ResizeObserver(schedule) : null;
		if (root) ro?.observe(root);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', schedule, { capture: true });
			window.removeEventListener('resize', schedule);
			ro?.disconnect();
		};
	};
	const toBody: Attachment<HTMLElement> = (node) => {
		document.body.appendChild(node);
		return () => node.remove();
	};

	const clear = () => {
		menuOpen = false;
		table.resetRowSelection();
		selectionAnchors.delete(table.getState);
	};
	const noun = $derived(shown === 1 ? 'row' : 'rows');
</script>

{#if mounted}
	<div class="contents" {@attach toBody}>
		{#if up}
			<!-- It appears in place, like the library's other floating
			     surfaces: a short rise (8px), a slight scale up from its
			     bottom center, where it is anchored, and a touch of blur
			     clearing. A toast's entrance (a slide by its own height) read
			     as the bar travelling across the rows it floats over. The
			     move springs (spring.moderate); the fade is a short ease-out
			     tween, so the bar doesn't creep the last few percent of its
			     opacity the way a spring would. It leaves the way it came,
			     quicker. -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="pointer-events-auto fixed z-[var(--z-sticky,30)] origin-bottom -translate-x-1/2 -translate-y-full"
				{@attach placeBar}
				{@attach motion(() => ({
					initial: reduceMotion() ? { opacity: 0 } : BAR_HIDDEN,
					animate: BAR_SHOWN,
					transition: {
						...spring.moderate,
						opacity: { type: 'tween', ease: 'easeOut', ...spring.moderate.exit },
					},
				}))}
				out:presence={{
					exit: reduceMotion()
						? {
								opacity: 0,
								transition: { type: 'tween', ease: 'easeOut', ...spring.moderate.exit },
							}
						: {
								...BAR_HIDDEN,
								transition: { type: 'tween', ease: 'easeIn', ...spring.moderate.exit },
							},
				}}
				onkeydown={(e) => {
					if (e.key === 'Escape' && !menuOpen) {
						e.preventDefault();
						clear();
					}
				}}
			>
				<Elevated
					offset={2}
					shadowLevel={3}
					role="toolbar"
					aria-label="Selected rows"
					class={cn(
						'flex items-center whitespace-nowrap',
						// A menu's own insets, 4px around the buttons; the count sits
						// 8px further in than a menu item's label (20px, 18px
						// compact), so it reads with room at the bar's rounded end.
						compact ? 'gap-1 p-1 pl-4.5' : 'gap-1 p-1 pl-5',
						shape.variant === 'sharp'
							? 'rounded-[1px]'
							: shape.variant === 'pill'
								? 'rounded-full'
								: 'rounded-xl',
						sizeClasses.text,
						className,
					)}
				>
					<span aria-live="polite" class="tabular-nums text-foreground">
						<!-- Read as one phrase; the digits that roll are for the eye. -->
						<span class="sr-only">{shown} selected</span>
						<span aria-hidden="true">
							<RollingCount value={shown} /> selected
						</span>
					</span>
					{#if items.length > 0}
						<!-- detail 0: pressed from the keyboard, not clicked.
						     The key caps end the button like a trailing icon does, so
						     it takes Button's own trailing inset (12px, 8px compact)
						     in place of the label's 16px. -->
						<Button
							variant="ghost"
							size={compact ? 'compact' : 'default'}
							bind:ref={actionsRef}
							onclick={(e: MouseEvent) => {
								keyOpened = e.detail === 0;
								menuOpen = true;
							}}
							aria-keyshortcuts={shortcut ?? undefined}
							class={cn('ml-1', shortcut && (compact ? 'pr-2' : 'pr-3'))}
						>
							Actions
							{#if shortcut}<CommandMenuShortcut keys={shortcut} class="ml-1" />{/if}
						</Button>
					{/if}
					<Tooltip content="Clear selection" shortcut="Esc">
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size={compact ? 'icon-compact' : 'icon'}
								aria-label="Clear selection"
								aria-keyshortcuts="Escape"
								onclick={clear}
							>
								<XIcon />
							</Button>
						{/snippet}
					</Tooltip>
				</Elevated>
			</div>
		{/if}
	</div>
{/if}
{#if items.length > 0}
	<!-- Bound only while rows are selected, so ⌘K reaches the page's
	     own palette the rest of the time. -->
	<CommandMenuDialog
		open={menuOpen}
		onOpenChange={onMenuOpenChange}
		shortcut={count > 0 ? shortcut : null}
		title="Selection actions"
		description={`Actions for the ${shown} selected ${noun}.`}
	>
		<CommandMenu {items}>
			<CommandMenuInput placeholder={placeholder ?? `Act on ${shown} ${noun}…`} />
			<CommandMenuList>
				<CommandMenuEmpty>No action matches.</CommandMenuEmpty>
			</CommandMenuList>
			<CommandMenuFooter />
		</CommandMenu>
	</CommandMenuDialog>
{/if}
