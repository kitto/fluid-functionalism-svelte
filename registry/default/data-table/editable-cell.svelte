<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (EditableCell, EditorBody) -->
<script lang="ts" module>
	import type { Row } from '@tanstack/table-core';
	import type { ColumnLines, DataTableEditor } from './data-table.svelte.js';
	import type { CellDisplay } from './select-editor.svelte';

	export interface EditableCellProps {
		editor: DataTableEditor;
		row: Row<unknown>;
		columnId: string;
		/** The editor's name: its column's (the table gives the row). */
		label: string;
		/** The column's text fitting: 2 lines or "wrap" edit in a textarea. */
		lines: ColumnLines | undefined;
		value: unknown;
		/** A select's trigger: the column's own cell. */
		display?: CellDisplay;
		/** The page's first row: its date editor carries the label's sizer. */
		lead?: boolean;
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { DatePicker, formatDateLabel } from '#lib/components/ui/date-picker/index.js';
	import FlexRender from './flex-render.svelte';
	import WrappingField from './wrapping-field.svelte';
	import LinkField from './link-field.svelte';
	import PlainTextField from './plain-text-field.svelte';
	import SelectEditor from './select-editor.svelte';
	import NumberEditor from './number-editor.svelte';
	import TagsEditor from './tags-editor.svelte';
	import RestField from './rest-field.svelte';
	import RestTags from './rest-tags.svelte';
	import {
		CELL_CONTROL,
		CELL_REACH,
		SELECT_TRIGGER,
		blurOnEscape,
		dayOf,
		editorOptions,
		editorType,
		firstEditorTarget,
		pressField,
		revealCell,
		tagsFit,
		toDate,
		toIsoDay,
		useEditContext,
		useEditHold,
		type DataTableSelectOption,
	} from './data-table.svelte.js';

	let {
		editor,
		row,
		columnId,
		label,
		lines,
		value,
		display,
		lead = false,
	}: EditableCellProps = $props();

	const ctx = useEditContext()!;
	let boxRef = $state<HTMLElement | null>(null);
	const hold = useEditHold(ctx, () => boxRef);
	const sizeClasses = useSize();
	const step = $derived(sizeClasses.variant === 'compact' ? 'compact' : 'default');
	const commit = (next: unknown) => ctx.commit(row, columnId, next);
	const type = $derived(editorType(editor));
	const options = $derived(editorOptions(editor));
	// The table's visible box, caught as the editor takes focus (before any
	// popup of its opens), so the popup stays inside it rather than reaching
	// past the edge of whatever holds the table.
	let boundary = $state.raw<Element | null>(null);
	const onFocus = () => {
		hold.onFocus();
		boundary = boxRef?.closest('[data-slot=scroll-area]') ?? null;
	};

	// The editors that carry a whole control (a menu, a combobox, a date
	// picker) are live only while they can be used. At rest the cell shows
	// a stand-in: the same pixels, a handful of plain elements, no state.
	// The pointer entering the row wakes the row's editors, well before a
	// click can land; focus on a stand-in (Tab) or a press on one (touch, a
	// script) wakes its own and hands the focus or the press on. An editor
	// goes back to sleep once the pointer has left its row and it holds
	// neither focus nor an open popup, so the live ones never add up to
	// more than a row or two. A table of always-live editors paid for
	// every one of them on first paint and again for each page, sort and
	// opened parent. The page's first date stays live: it carries the
	// label sizer the others read.
	const lazy = $derived(
		type === 'select' || type === 'number' || type === 'tags' || (type === 'date' && !lead),
	);
	let live = $state(false);
	let restRef = $state<HTMLElement | null>(null);
	let wake: { how: 'focus' | 'press'; pick?: (box: Element) => HTMLElement | null } | null = null;
	let over = false;
	let idle: ReturnType<typeof setTimeout> | undefined;
	const sleep = () => {
		clearTimeout(idle);
		// After the hold's own check (60ms), which settles whether focus left.
		idle = setTimeout(() => {
			if (over || hold.busy() || boxRef?.contains(document.activeElement)) return;
			live = false;
		}, 120);
	};
	const onBlur = () => {
		hold.onBlur();
		if (lazy) sleep();
	};
	$effect(() => {
		if (!lazy) return;
		const kind = type;
		const tr = untrack(() => (restRef ?? boxRef)?.closest('tr'));
		if (!tr) return;
		// Not urgent: rows passing under the pointer (a sweep, a scroll) wake
		// without holding anything up, and one the pointer has already left
		// by the time React gets to it never mounts at all.
		// Only the editors typed into in place (number, tags) wake under the
		// pointer. A select and a date are pop-ups behind a trigger the
		// stand-in already is: they wait for the press.
		const hover = kind === 'number' || kind === 'tags';
		const enter = () => {
			over = true;
			clearTimeout(idle);
			if (hover) live = true;
		};
		const leave = () => {
			over = false;
			sleep();
		};
		// A press wakes at once. One that lands on this cell's stand-in (a
		// click the instant the pointer enters the row, a touch) is handed to
		// the editor as it mounts: the element under the press is gone by the
		// time it lifts, so no click would follow. On a chip's ✕, that ✕ is
		// pressed rather than the field. Read here, in the capture phase: the
		// editor is in place before the event reaches the stand-in.
		const down = (e: PointerEvent) => {
			const target = e.target instanceof Element ? e.target : null;
			// Its own cell's press only (the padding included: the cell's click
			// then presses the editor, awake by then).
			const rest = restRef;
			if (!rest || !target || !rest.closest('td')?.contains(target)) return;
			if (e.button === 0 && rest.contains(target)) {
				const tag = target.closest<HTMLElement>('[data-rest-remove]')?.dataset.restRemove;
				wake = {
					how: 'press',
					pick:
						tag === undefined
							? undefined
							: (box) => box.querySelector<HTMLElement>(`[aria-label="Remove ${CSS.escape(tag)}"]`),
				};
				// The press's own mousedown follows, aimed at whatever is left
				// where the stand-in was (an ancestor, as far out as the page),
				// and would take the focus the editor was just given, by default
				// or through that ancestor's own handler. Nothing else hears it.
				// (Only the real one: the press handed to the editor sends its own.)
				const keep = (down: Event) => {
					if (!down.isTrusted) return;
					document.removeEventListener('mousedown', keep, true);
					down.preventDefault();
					down.stopPropagation();
				};
				const done = (up: Event) => {
					if (!up.isTrusted) return;
					document.removeEventListener('mousedown', keep, true);
					document.removeEventListener('pointerup', done, true);
				};
				document.addEventListener('mousedown', keep, true);
				document.addEventListener('pointerup', done, true);
			}
			live = true;
		};
		tr.addEventListener('pointerenter', enter);
		tr.addEventListener('pointerleave', leave);
		tr.addEventListener('pointerdown', down, true);
		return () => {
			clearTimeout(idle);
			tr.removeEventListener('pointerenter', enter);
			tr.removeEventListener('pointerleave', leave);
			tr.removeEventListener('pointerdown', down, true);
		};
	});
	$effect(() => {
		// Focus moves as the editor mounts, so it is never seen anywhere else.
		// A press waits for the control's own effects: a part pressed before
		// them (a chip's ✕) didn't answer yet.
		if (!live) return;
		const woken = wake;
		const box = untrack(() => boxRef);
		if (!woken || !box) return;
		wake = null;
		if (woken.how === 'focus') {
			firstEditorTarget(box)?.focus();
			return;
		}
		const pick = woken.pick;
		if (!pick) {
			const field = firstEditorTarget(box);
			if (field) pressField(field);
			return;
		}
		// A part of a list (a chip) knows its own place only a render after
		// it mounts: pressed sooner, its ✕ removes nothing.
		const frame = requestAnimationFrame(() => {
			const part = pick(box);
			if (part) pressField(part);
		});
		return () => cancelAnimationFrame(frame);
	});
	// The stand-in's tab stop: focus or a click on it wakes the editor and
	// goes on to the real control.
	const rest = {
		onfocus: () => {
			wake ??= { how: 'focus' };
			live = true;
		},
		onclick: () => {
			wake ??= { how: 'press' };
			live = true;
		},
	};

	const text = $derived(value == null ? '' : String(value));
	const date = $derived(type === 'date' ? toDate(value) : undefined);
	const link = $derived(options.link);
</script>

<!-- A box of no layout of its own, there to hear Escape from any editor
     and to bring the cell into view as one takes focus. Before the editor
     hears it: a Combobox field takes Esc on a closed list as "clear", and a
     number just confirmed was wiped. Safari doesn't focus a button on click:
     the press brings it in too. -->
<div
	class="contents"
	role="presentation"
	onkeydowncapture={blurOnEscape}
	onfocusin={revealCell}
	onpointerdowncapture={revealCell}
>
	{#if type === 'text' && !link && (lines === 2 || lines === 'wrap')}
		<!-- A link keeps its own field (the text follows the link) at any lines. -->
		<div bind:this={boxRef} onfocusin={onFocus} onfocusout={onBlur} class="min-w-0">
			<WrappingField
				{label}
				value={text}
				placeholder={options.placeholder}
				maxLines={lines === 2 ? 2 : undefined}
				onChange={commit}
				onKeyDown={(e) => {
					// One paragraph: Enter finishes, as in the one-line field.
					if (e.key === 'Enter') {
						e.preventDefault();
						e.currentTarget.blur();
					}
				}}
			/>
		</div>
	{:else if type === 'text' && link}
		<LinkField
			bind:boxRef={
				() => boxRef as HTMLDivElement | null, (node) => (boxRef = node as HTMLElement | null)
			}
			{onFocus}
			{onBlur}
			{label}
			value={text}
			href={typeof link === 'function'
				? link(text)
				: /^[a-z][a-z\d+.-]*:/i.test(text)
					? text
					: `https://${text}`}
			placeholder={options.placeholder}
			onChange={commit}
		/>
	{:else if type === 'text'}
		<div
			bind:this={boxRef}
			onfocusin={onFocus}
			onfocusout={onBlur}
			class="relative h-[1lh] min-w-0"
		>
			<PlainTextField {label} value={text} placeholder={options.placeholder} onChange={commit} />
		</div>
	{:else if type === 'select'}
		{#if !live}
			<div bind:this={restRef} class={CELL_CONTROL}>
				<button
					type="button"
					aria-label={`${label}: ${text}`}
					aria-haspopup="menu"
					aria-expanded={false}
					{...rest}
					class={SELECT_TRIGGER}
				>
					{#if display}
						<FlexRender content={display.content} context={display.context} />
					{:else}
						{text}
					{/if}
				</button>
			</div>
		{:else}
			<SelectEditor
				bind:boxRef={
					() => boxRef as HTMLDivElement | null, (node) => (boxRef = node as HTMLElement | null)
				}
				{hold}
				{onFocus}
				{onBlur}
				value={text}
				options={(options.options as readonly DataTableSelectOption[] | undefined) ?? []}
				{label}
				{display}
				{boundary}
				onChange={commit}
			/>
		{/if}
	{:else if type === 'number'}
		{#if !live}
			<div bind:this={restRef} class={cn(CELL_CONTROL, CELL_REACH.number[step])}>
				<RestField compact={step === 'compact'} class="tabular-nums">
					<!-- No width of its own, like the field it stands for: the
					     column's width comes from its header. -->
					<span
						role="combobox"
						tabindex={0}
						aria-label={label}
						aria-expanded={false}
						aria-haspopup="listbox"
						{...rest}
						class={cn(
							'w-0 min-w-0 flex-1 overflow-hidden whitespace-nowrap outline-none',
							sizeClasses.field,
							step === 'compact' ? 'leading-5' : 'leading-6',
							typeof value !== 'number' && 'text-muted-foreground',
						)}
					>
						{typeof value === 'number' ? String(value) : options.placeholder}
					</span>
				</RestField>
			</div>
		{:else}
			<NumberEditor
				{boundary}
				reach={CELL_REACH.number[step]}
				bind:boxRef={
					() => boxRef as HTMLDivElement | null, (node) => (boxRef = node as HTMLElement | null)
				}
				{onFocus}
				{onBlur}
				value={typeof value === 'number' ? value : null}
				options={options.options as readonly number[] | undefined}
				placeholder={options.placeholder}
				{label}
				onChange={commit}
			/>
		{/if}
	{:else if type === 'date'}
		{#if lazy && !live}
			{@const shown = date ? formatDateLabel(date) : (options.placeholder ?? 'Pick a date')}
			<div
				bind:this={restRef}
				class={cn(
					CELL_CONTROL,
					CELL_REACH.date[step],
					'[&_[data-slot=date-picker-trigger]>span]:min-w-(--ff-date-w)',
				)}
			>
				<div
					data-slot="date-picker"
					class={cn(
						'relative inline-flex min-w-0 items-center',
						sizeClasses.control,
						sizeClasses.text,
					)}
				>
					<span class="inline-flex h-full items-center">
						<button
							type="button"
							data-slot="date-picker-trigger"
							aria-label={`${label}: ${shown}`}
							aria-haspopup="dialog"
							aria-expanded={false}
							{...rest}
							class={cn(
								'relative z-[1] inline-flex h-full cursor-pointer items-center whitespace-nowrap outline-none',
								step === 'compact' ? 'px-1.5' : 'px-2',
								date ? 'text-foreground' : 'text-muted-foreground',
							)}
						>
							<span class="inline-grid text-left tabular-nums">
								<span class="col-start-1 row-start-1 [text-box:trim-both_cap_alphabetic]"
									>{shown}</span
								>
							</span>
						</button>
					</span>
				</div>
			</div>
		{:else}
			<!-- A date trigger holds the width of its widest label, so no date
			     changes the trigger's size. DatePicker does that with an
			     invisible stack of every weekday and month name, 26 elements a
			     trigger. In a table only the page's first row carries the stack:
			     its width is read into --ff-date-w (see DataTable), and every
			     other row's label takes it as a min-width. Same widths, a
			     fraction of the elements. -->
			<div
				bind:this={boxRef}
				onfocusin={onFocus}
				onfocusout={onBlur}
				data-date-lead={lead || undefined}
				class={cn(
					CELL_CONTROL,
					CELL_REACH.date[step],
					!lead && '[&_[data-slot=date-picker-trigger]>span]:min-w-(--ff-date-w)',
				)}
			>
				<DatePicker
					variant="ghost"
					fitLabel={!lead}
					aria-label={label}
					value={date}
					placeholder={options.placeholder}
					onOpenChange={hold.onOpenChange}
					onValueChange={(next: Date | undefined) => {
						const day = next instanceof Date ? next : undefined;
						// A string keeps whatever follows its day (a timestamp's time).
						commit(
							day
								? typeof value === 'string'
									? toIsoDay(day) + (dayOf(value) ? value.slice(10) : '')
									: day
								: null,
						);
					}}
					class="min-w-0"
				/>
			</div>
		{/if}
	{:else if !live}
		<div
			bind:this={restRef}
			class={cn(CELL_CONTROL, CELL_REACH.tags[step], tagsFit(lines === 'wrap'))}
		>
			<RestTags
				tags={Array.isArray(value) ? (value as string[]) : []}
				{label}
				placeholder={options.placeholder}
				compact={step === 'compact'}
				{rest}
			/>
		</div>
	{:else}
		<TagsEditor
			{boundary}
			wrap={lines === 'wrap'}
			reach={CELL_REACH.tags[step]}
			bind:boxRef={
				() => boxRef as HTMLDivElement | null, (node) => (boxRef = node as HTMLElement | null)
			}
			{onFocus}
			{onBlur}
			value={Array.isArray(value) ? (value as string[]) : []}
			options={(options.options as readonly string[] | undefined) ?? []}
			creatable={!!options.creatable}
			placeholder={options.placeholder}
			{label}
			onChange={commit}
		/>
	{/if}
</div>
