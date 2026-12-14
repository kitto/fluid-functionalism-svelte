<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/demo-data.tsx @ d26eb157 (SortableTable) -->
<script lang="ts">
	import { useDataTable, DataTable, DataTableTitle } from '#lib/components/ui/data-table/index.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import {
		clickStep,
		useLoop,
		usePlayback,
		useScriptCursor,
	} from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { GLIDE, useScriptFocus } from './scripted.svelte.js';
	import { PAYMENTS } from './demo-data.js';
	import { sortOnlyColumns } from './columns.js';

	/** Sorting alone: no toolbar, no pagination, every row on one page. */
	const data = PAYMENTS.slice(0, 5);
	// Opens sorted, so the arrow and the order show.
	const table = useDataTable(() => ({
		data,
		columns: sortOnlyColumns,
		initialState: { sorting: [{ id: 'amount', desc: true }] },
	}));
	// Skeleton rows until the fonts are in: see useFontsReady.
	const ready = useFontsReady();
	// Left alone, the section plays itself: a cursor opens a header's menu
	// and picks a sort, three times: Amount turns over, Status takes the
	// sort, Amount takes it back. A menu takes focus when it opens, so the
	// script only opens one while nobody else holds focus, and hands focus
	// back to the page after each pick.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const focus = useScriptFocus(rootRef, bind);
	const on = $derived(playing() && ready() && !focus.paused());
	// The menu renders in a portal: the cursor hovers it too.
	const cursor = useScriptCursor(rootRef, () => on, '[role=menu]');
	// The script's own menu is the one holding focus (a menu takes it on
	// opening): never another that happens to be open on the page.
	const menu = () =>
		focus.scripting.current ? document.activeElement?.closest('[role=menu]') : null;
	const menuItem = (n: number) => menu()?.querySelectorAll<HTMLElement>('[role^=menuitem]')[n];
	const pick = (column: string, item: number, holdMs: number) => {
		const header = `thead th[data-column-id=${column}] button[aria-haspopup]`;
		return [
			...clickStep(
				cursor,
				header,
				0,
				() => {
					if (focus.take()) rootRef.current?.querySelector<HTMLElement>(header)?.click();
				},
				450,
			),
			{
				ms: GLIDE + 350,
				run: () => {
					const el = menuItem(item);
					if (el) cursor.goto(el);
				},
			},
			{
				ms: 120,
				run: () => {
					const el = menuItem(item);
					if (!el) return;
					cursor.click();
					el.click();
				},
			},
			// The closing menu sends focus to its header; back to the page.
			{ ms: holdMs, run: focus.giveBack },
		];
	};
	let settle: ReturnType<typeof setTimeout> | undefined;
	$effect(() => () => clearTimeout(settle));
	const steps = [
		...pick('amount', 0, 1500),
		...pick('status', 0, 1500),
		...pick('amount', 1, 2000),
	];
	useLoop(
		() => on,
		() => steps,
		() => {
			if (!focus.scripting.current) return;
			// A visitor took over with the script's menu open: close it, then
			// hand focus back once the menu has returned it.
			menu()?.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
			);
			settle = setTimeout(focus.giveBack, 100);
		},
	);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...focus.bind}>
	<CursorLayer {rootRef} {cursor} playing={on} />
	<!-- h3 here: the docs section above is the h2. -->
	<DataTableTitle as="h3" {table} class="mb-1 font-heading-display">Payments</DataTableTitle>
	<DataTable {table} loading={!ready()} loadingRows={5} />
</div>
