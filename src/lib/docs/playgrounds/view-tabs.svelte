<!-- Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/view-tabs.tsx @ d26eb157 (ViewTabs) -->
<script lang="ts" module>
	// Saved views as tabs you can rename, delete and reorder: the Saved views
	// demo's. Docs code, built from the library's Tabs.
	// Svelte: RowReveal, the playground's, is not ported (playgrounds are out of v1).
	export interface ViewTab {
		/** Stable through renames and reorders: the tab's key, so a dragged tab
		 *  (and its focus) moves with its view. */
		id: number;
		name: string;
	}

	export interface ViewTabsProps {
		/** The first tab: the table as it starts. Never renamed, moved or deleted. */
		first: string;
		/** The saved views, after it. */
		views: readonly ViewTab[];
		/** The open tab: 0 is `first`, a saved view is its index + 1. */
		selected: number;
		onSelect: (tab: number) => void;
		/** By index among `views`. */
		onRename: (view: number, name: string) => void;
		onDelete: (view: number) => void;
		/** By tab index, both 1 or more. The caller moves the view and keeps the
		 *  open tab open. */
		onMove: (from: number, to: number) => void;
		/** A tab to open for naming (a view just saved), then `onNameRequested`. */
		nameRequest?: number | null;
		onNameRequested?: () => void;
		class?: string;
	}

	/** A view's name takes 192px of its tab at most, then cuts short with an
	 *  ellipsis: a long name (or one being typed) no longer pushes the other
	 *  tabs and the tools off the row. Being named, the field keeps to the
	 *  same width and scrolls its text. Clipped sideways only: the labels'
	 *  text box is trimmed to the cap height, and a full clip would cut their
	 *  descenders. */
	const VIEW_NAME_CAP =
		'[&_span>span]:max-w-48 [&_span>span]:overflow-x-clip [&_span>span]:text-ellipsis [&_span>span]:whitespace-nowrap';
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { animate } from 'motion';
	import { spring } from '#lib/springs.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { fieldTouchClass, typeClass, useSize } from '#lib/size-context/index.js';
	import { cn } from '#lib/utils.js';
	import { motion } from '#lib/motion/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';

	/** Naming a view happens inline, in its tab: the tab's own label becomes
	 *  the draft, so the tab grows as you type and pushes the ones after it,
	 *  and a bare field sits on that label (the tab's fill shows through, no
	 *  box or shadow of its own), with a × fading in at the tab's end. Clicking
	 *  the open tab again opens it to rename (the click that opens a tab only
	 *  opens it). Enter or a click away keeps the
	 *  name, Esc keeps the old one, and the × deletes the view.
	 *
	 *  Saved tabs reorder the way the table's column headers do (the first
	 *  stays first): past 4px a press lifts a copy of the tab that follows the
	 *  pointer (80%, the pressed fill, held inside the row), its slot empties,
	 *  a 2px accent bar marks where it lands, and it moves on release, the
	 *  other tabs sliding to their new places. The click the drag ends with is
	 *  swallowed, so it doesn't rename. Alt + ← / → moves a focused tab. */
	let {
		first,
		views,
		selected,
		onSelect,
		onRename,
		onDelete,
		onMove,
		nameRequest = null,
		onNameRequested,
		class: className,
	}: ViewTabsProps = $props();
	const shape = useShape();
	const icons = useIcons();
	const XIcon = $derived(icons.x);
	// The tabs take the page's size setting: their dragged copy and the name
	// field over a tab follow the same type.
	const size = useSize();
	const tabType = $derived(size.variant === 'compact' ? 'compact' : 'default');

	let tabsRef = $state<HTMLDivElement | null>(null);
	let naming = $state<{ at: number; draft: string } | null>(null);
	const nameView = (i: number, name: string) => (naming = { at: i - 1, draft: name });
	// Where the field and its × sit, read from the tab after each keystroke
	// has resized it: the label's left edge and type, the tab's right end.
	let nameBox = $state<{
		left: number;
		top: number;
		width: number;
		height: number;
		weight: string;
	} | null>(null);
	// Naming ends from an event (Enter, Esc, a blur, the ×): the place read
	// for it goes with it, so the next field waits for its own.
	const endNaming = () => {
		naming = null;
		nameBox = null;
	};
	$effect(() => {
		if (!naming) return;
		const at = naming.at;
		void naming.draft;
		const box = tabsRef;
		const tab = box?.querySelectorAll<HTMLElement>('[role=tab]')[at + 1];
		const label = tab?.querySelector<HTMLElement>('span > span:not([aria-hidden])');
		if (!box || !tab || !label) return;
		const b = box.getBoundingClientRect();
		const t = tab.getBoundingClientRect();
		const l = label.getBoundingClientRect();
		const next = {
			left: l.left - b.left,
			top: t.top - b.top,
			width: t.right - l.left,
			height: t.height,
			weight: getComputedStyle(label).fontVariationSettings,
		};
		const old = untrack(() => nameBox);
		if (!old || JSON.stringify(old) !== JSON.stringify(next)) nameBox = next;
	});
	// A view saved this update gets its field with its tab: the request is
	// taken as it arrives, then answered.
	let asked: number | null = null;
	$effect.pre(() => {
		const request = nameRequest;
		if (request === asked) return;
		asked = request;
		if (request !== null)
			naming = { at: request - 1, draft: untrack(() => views[request - 1]?.name) ?? '' };
	});
	$effect(() => {
		if (nameRequest !== null) untrack(() => onNameRequested?.());
	});
	// The field takes focus with its name selected, once per opening.
	let nameRef = $state<HTMLInputElement | null>(null);
	// (The field mounts once its place is read, an update after naming starts.)
	const namingAt = $derived(naming?.at ?? null);
	const fieldPlaced = $derived(nameBox !== null);
	$effect(() => {
		if (namingAt === null || !fieldPlaced) return;
		untrack(() => {
			nameRef?.focus({ preventScroll: true });
			nameRef?.select();
		});
	});
	const commitName = () => {
		if (!naming) return;
		const name = naming.draft.trim();
		if (name) onRename(naming.at, name);
		endNaming();
	};
	// (The tabs fire no change for the tab already open: its own click does.)
	// Only a click on the tab that was open when the press began, pointer
	// or key: the Radix tabs open one on the press (mousedown, or keydown for
	// Enter and Space), so by its click the tab just opened is the open one
	// too, and switching views went straight to naming. A click with no
	// press before it (a script, assistive tech) goes by the open tab.
	// Svelte: Base UI's tabs open one on its click, which may run before this one; the same
	// gate keeps that click from naming the tab it just opened.
	let openAtPress: number | null = null;
	const renameView = (i: number) => {
		const wasOpen = openAtPress ?? selected;
		openAtPress = null;
		if (i !== selected || i !== wasOpen || i === 0) return;
		nameView(i, views[i - 1]?.name ?? '');
	};

	let dragged = false;
	let tabGhostRef = $state<HTMLDivElement | null>(null);
	let tabGhost = $state<{
		label: string;
		top: number;
		left: number;
		width: number;
		height: number;
	} | null>(null);
	let tabDrag = $state<{ from: number; bar: number | null } | null>(null);
	// Tab lefts before a move, by view id, so the next update slides them.
	let tabLefts: Map<number, number> | null = null;
	const tabEls = () => [...(tabsRef?.querySelectorAll<HTMLElement>('[role=tab]') ?? [])];
	const moveViewTab = (from: number, to: number) => {
		if (to === from || to < 1 || from < 1) return;
		tabLefts = new Map(
			tabEls().map((t) => [Number(t.dataset.viewId), t.getBoundingClientRect().left]),
		);
		onMove(from, to);
	};
	$effect(() => {
		void views;
		const before = tabLefts;
		if (!before) return;
		tabLefts = null;
		for (const t of tabEls()) {
			const was = before.get(Number(t.dataset.viewId));
			const dx = was === undefined ? 0 : was - t.getBoundingClientRect().left;
			if (dx) animate(t, { x: [dx, 0] }, spring.moderate);
		}
	});
	const onTabsPointerDown = (e: PointerEvent) => {
		openAtPress = selected;
		if (e.button !== 0 || naming) return;
		const box = tabsRef;
		const from = tabEls().findIndex((t) => t.contains(e.target as Node));
		if (!box || from < 1) return;
		const tab = tabEls()[from];
		const rect = tab.getBoundingClientRect();
		const startX = e.clientX;
		let moved = false;
		let to = from;
		// Where the dragged tab would land for a pointer x: before the first
		// saved tab whose middle is past it, or last.
		const land = (x: number) => {
			const els = tabEls();
			const i = els.findIndex(
				(t, k) =>
					k >= 1 && x < t.getBoundingClientRect().left + t.getBoundingClientRect().width / 2,
			);
			const slot = i === -1 ? els.length : i;
			// A slot right before or after itself is no move.
			const target = slot > from ? slot - 1 : slot;
			const b = box.getBoundingClientRect();
			const barX =
				i === -1
					? els[els.length - 1].getBoundingClientRect().right - b.left + 1
					: els[i].getBoundingClientRect().left - b.left - 3;
			return { target: Math.max(1, target), bar: target === from ? null : barX };
		};
		const move = (ev: PointerEvent) => {
			if (!moved && Math.abs(ev.clientX - startX) < 4) return;
			if (!moved) {
				moved = true;
				dragged = true;
				tabGhost = {
					label: tab.textContent?.slice(0, (tab.textContent?.length ?? 0) / 2) ?? '',
					top: rect.top,
					left: rect.left,
					width: rect.width,
					height: rect.height,
				};
			}
			// The ghost stays within the row of tabs.
			const b = box.getBoundingClientRect();
			const dx = Math.min(Math.max(ev.clientX - startX, b.left - rect.left), b.right - rect.right);
			if (tabGhostRef) tabGhostRef.style.transform = `translateX(${dx}px)`;
			const next = land(startX + dx);
			to = next.target;
			tabDrag = { from, bar: next.bar };
		};
		const up = () => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
			tabGhost = null;
			tabDrag = null;
			if (!moved) return;
			// The release's click would rename the tab: swallowed for this one
			// gesture (a drop off the tab fires none, so the guard comes off on
			// the next tick).
			const swallow = (ev: Event) => ev.stopPropagation();
			window.addEventListener('click', swallow, { capture: true, once: true });
			setTimeout(() => {
				window.removeEventListener('click', swallow, { capture: true });
				dragged = false;
			}, 0);
			moveViewTab(from, to);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	};
	const onTabsKeyDown = (e: KeyboardEvent) => {
		if (e.key === 'Enter' || e.key === ' ') openAtPress = selected;
		if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
		const from = tabEls().findIndex((t) => t === document.activeElement);
		if (from < 1) return;
		const to = from + (e.key === 'ArrowLeft' ? -1 : 1);
		if (to < 1 || to > views.length) return;
		e.preventDefault();
		e.stopPropagation();
		moveViewTab(from, to);
	};
	const toBody = (node: HTMLElement) => {
		document.body.appendChild(node);
		return () => node.remove();
	};
	const all = $derived([{ id: 0, name: first }, ...views]);
</script>

<div bind:this={tabsRef} class={cn('relative flex items-center gap-1', className)}>
	<Tabs
		selectedIndex={selected}
		onSelect={(i) => !dragged && onSelect(i)}
		onpointerdowncapture={onTabsPointerDown}
		onkeydowncapture={onTabsKeyDown}
		aria-label="Views"
	>
		{#each all as { id, name }, i (id)}
			{@const editing = naming !== null && naming.at === i - 1}
			<!-- Being named, the tab sizes to the draft (spaces kept, so a
			     trailing one widens it too), its own text hidden under the
			     field, with room at its end for the ×. The dragged tab's slot
			     shows empty; its copy rides the pointer. -->
			<TabsItem
				index={i}
				label={editing && naming ? naming.draft.replace(/ /g, ' ') || ' ' : name}
				data-view-id={id}
				class={cn(
					VIEW_NAME_CAP,
					i > 0 && 'touch-none select-none',
					tabDrag?.from === i && 'invisible',
					editing && 'pr-8 [&_span]:!text-transparent',
				)}
				onclick={() => renameView(i)}
			/>
		{/each}
	</Tabs>
	{#if tabDrag?.bar != null}
		<!-- Where the tab lands: the column drag's 2px accent bar. -->
		<span
			aria-hidden="true"
			class="pointer-events-none absolute inset-y-1 w-0.5 rounded-full bg-[var(--fluid-accent,#6B97FF)]"
			style:left="{tabDrag.bar}px"
		></span>
	{/if}
	{#if tabGhost}
		<!-- The lifted tab: the pressed fill over the page background,
		     at 80%, following the pointer. The dragged tab's own corners and type. -->
		<div
			bind:this={tabGhostRef}
			aria-hidden="true"
			class={cn(
				'pointer-events-none fixed z-[var(--z-popover,60)] flex items-center justify-center whitespace-nowrap bg-background bg-[linear-gradient(var(--active),var(--active))] px-3 text-foreground opacity-80',
				typeClass('body', tabType),
				shape.item,
			)}
			style:top="{tabGhost.top}px"
			style:left="{tabGhost.left}px"
			style:width="{tabGhost.width}px"
			style:height="{tabGhost.height}px"
			{@attach toBody}
		>
			{tabGhost.label}
		</div>
	{/if}
	{#if naming && nameBox}
		<!-- The bare field on the tab's label, in the label's own type and
		     weight, so the name doesn't move or change size as it turns
		     editable; the tab's fill behind it is the only surface. -->
		<span
			class={cn('absolute z-10 flex items-center', typeClass('body', tabType))}
			style:left="{nameBox.left}px"
			style:top="{nameBox.top}px"
			style:width="{nameBox.width}px"
			style:height="{nameBox.height}px"
		>
			<!-- 16px on touch screens, so iOS doesn't zoom into the field. -->
			<input
				bind:this={nameRef}
				aria-label="View name"
				value={naming.draft}
				oninput={(e) => {
					if (naming) naming = { ...naming, draft: e.currentTarget.value };
				}}
				onblur={(e) => {
					// Leaving for the field's own ×: that click decides.
					if ((e.relatedTarget as Element | null)?.closest('[data-view-delete]')) return;
					commitName();
				}}
				onkeydown={(e) => {
					if (e.key === 'Enter') commitName();
					if (e.key === 'Escape') endNaming();
				}}
				style:font-variation-settings={nameBox.weight}
				class={cn(
					'h-full min-w-0 flex-1 bg-transparent p-0 text-foreground outline-none',
					fieldTouchClass,
				)}
			/>
			<Tooltip content="Delete view">
				{#snippet children(props)}
					<!-- Fades in as the tab turns editable. -->
					<button
						{...props}
						type="button"
						data-view-delete=""
						aria-label="Delete view"
						onclick={() => {
							const at = naming?.at ?? 0;
							endNaming();
							onDelete(at);
						}}
						{@attach motion(() => ({
							initial: { opacity: 0 },
							animate: { opacity: 1 },
							transition: spring.fast,
						}))}
						class={cn(
							'mr-0.5 grid size-6 shrink-0 cursor-pointer place-items-center text-muted-foreground outline-none hover:bg-hover hover:text-destructive',
							shape.item,
						)}
					>
						<XIcon size={14} strokeWidth={1.5} />
					</button>
				{/snippet}
			</Tooltip>
		</span>
	{/if}
</div>
