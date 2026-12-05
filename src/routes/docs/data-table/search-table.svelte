<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/demo-data.tsx @ 033f95e7 (SearchTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableSearch,
		DataTableTitle,
	} from '#lib/components/ui/data-table/index.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import {
		glideStep,
		useLoop,
		usePlayback,
		useScriptCursor,
	} from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { retypeSteps, useHoldHeight } from './scripted.svelte.js';
	import { PAYMENTS } from './demo-data.js';
	import { sortOnlyColumns } from './columns.js';

	/** A search over every column, and an empty state when nothing matches. */
	const data = PAYMENTS.slice(0, 6);
	const table = useDataTable(() => ({ data, columns: sortOnlyColumns }));
	const ready = useFontsReady();
	// Left alone, the section plays itself: a cursor clicks the field and
	// types a search that leaves 3 rows, one that leaves none, then clears
	// it. The field's text is set without taking focus. Every row shows at
	// rest and the demo keeps that height, so the page below it stays put.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const on = $derived(playing() && ready());
	const cursor = useScriptCursor(rootRef, () => on);
	useHoldHeight(rootRef);
	const field = () => rootRef.current?.querySelector<HTMLInputElement>('input[type=search]');
	const steps = [
		glideStep(cursor, 'input[type=search]', 0),
		{ ms: 300, run: () => cursor.click() },
		...retypeSteps(field, '', 'success', 1800),
		...retypeSteps(field, 'success', 'refund', 2000),
		...retypeSteps(field, 'refund', '', 1800),
	];
	useLoop(
		() => on,
		() => steps,
	);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...bind}>
	<CursorLayer {rootRef} {cursor} playing={on} />
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">Payments</DataTableTitle>
		<span class="ml-auto"></span>
		<!-- Always open: the script types into it. -->
		<DataTableSearch {table} placeholder="Search payments…" collapsible={false} />
	</div>
	<DataTable
		{table}
		loading={!ready()}
		loadingRows={6}
		empty={{ title: 'No payments match', description: 'Try an email, a status, or an amount.' }}
	/>
</div>
