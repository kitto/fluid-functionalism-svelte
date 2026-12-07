<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (FilterChip) -->
<script lang="ts" module>
	import type { SizeVariant } from '#lib/size-context/index.js';
	import type { DataTableFilterValue, ResolvedFilter } from './data-table.svelte.js';

	export interface FilterChipProps {
		label: string;
		filter: ResolvedFilter;
		value: Exclude<DataTableFilterValue, string>;
		autoOpen: boolean;
		compact: boolean;
		size?: SizeVariant;
		onChange: (value: DataTableFilterValue) => void;
		onRemove: () => void;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { motion, motionStyle, useReducedMotion, type MotionProps } from '#lib/motion/index.js';
	import { useFluidHover, useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { DatePicker, type DateRange } from '#lib/components/ui/date-picker/index.js';
	import {
		DropdownContent,
		DropdownMenu,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';
	import OpMenu from './op-menu.svelte';
	import BadgeDot from './badge-dot.svelte';
	import {
		CHIP_FIELD,
		TEXT_OPS,
		datePresets,
		toDate,
		toIsoDay,
		useRevealWait,
		type DataTableTextOp,
	} from './data-table.svelte.js';

	/** One filter: "Status is Active, Invited ×". */
	let { label, filter, value, autoOpen, compact, size, onChange, onRemove }: FilterChipProps =
		$props();

	const icons = useIcons();
	const X = $derived(icons.x);
	const shape = useShape();
	const sizeClasses = useSize(() => size);
	// A chip that is still coming in opens its editor once it has landed,
	// not while it moves.
	const wait = useRevealWait()();
	// Once, as it mounts: the wait ends when the chip lands.
	// svelte-ignore state_referenced_locally
	let open = $state(autoOpen && wait === 0);
	$effect(() => {
		// svelte-ignore state_referenced_locally
		if (!autoOpen || wait === 0) return;
		const id = setTimeout(() => (open = true), wait);
		return () => clearTimeout(id);
	});
	let typing = $state(false);
	// The DatePicker field's recipe: a hairline box, its parts 2px inside
	// with corners nested in its radius (8 - 3 = 5px, 20 - 3 = 17px), and one
	// fluid hover gliding between the filter and its ×.
	let boxRef = $state<HTMLSpanElement | null>(null);
	const hover = useFluidHover(
		() => boxRef,
		() => ({ axis: 'x', gapClick: false }),
	);
	// Three stops for the gliding fill: the word (when it's a menu), the
	// value, and the ×.
	let verbRef = $state<HTMLButtonElement | null>(null);
	let valueRef = $state<HTMLElement | null>(null);
	let clearRef = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => hover.registerItem,
		() => 0,
		() => verbRef,
	);
	useRegisterFluidHoverItem(
		() => hover.registerItem,
		() => 1,
		() => valueRef,
	);
	useRegisterFluidHoverItem(
		() => hover.registerItem,
		() => 2,
		() => clearRef,
	);
	// The parts' own width, read as it changes: the box springs to it (plus
	// its 1px border and 2px inset on each side).
	let contentRef = $state<HTMLSpanElement | null>(null);
	let contentWidth = $state<number | null>(null);
	const reduceMotion = useReducedMotion();
	$effect(() => {
		const el = contentRef;
		if (!el) return;
		const observer = new ResizeObserver(() => (contentWidth = el.offsetWidth));
		observer.observe(el);
		return () => observer.disconnect();
	});
	const innerRadius = $derived(
		{ rounded: 'rounded-[5px]', pill: 'rounded-[17px]', sharp: 'rounded-none' }[shape.variant],
	);
	const segment = $derived(
		cn(
			'relative z-[1] inline-flex h-full min-w-0 items-center gap-1 outline-none',
			// 4px around the word and the value (the × keeps its square).
			'px-1',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			// The part whose menu is open stays pressed until it closes, as any
			// trigger does: the pointer has left it for the menu.
			'transition-[background-color] duration-80 aria-expanded:bg-active',
			innerRadius,
		),
	);

	const textOp = $derived(value.kind === 'text' ? (value.op ?? 'contains') : 'contains');
	const dateOp = $derived(value.kind === 'date' ? (value.op ?? 'between') : 'between');
	const negate = $derived(value.kind === 'options' && value.op === 'is not');
	const many = $derived(value.kind === 'options' && value.values.length > 1);
	const op = $derived(
		value.kind === 'text'
			? textOp
			: value.kind === 'number'
				? 'from'
				: value.kind === 'date'
					? dateOp
					: negate
						? many
							? 'is none of'
							: 'is not'
						: many
							? 'is any of'
							: 'is',
	);
	const num = (raw: string) => (raw === '' || Number.isNaN(Number(raw)) ? undefined : Number(raw));
	const single = $derived(
		value.kind !== 'date'
			? undefined
			: dateOp === 'before'
				? value.to
				: dateOp === 'after'
					? value.from
					: undefined,
	);
	const range = $derived<DateRange | undefined>(
		value.kind === 'date' && (value.from || value.to)
			? {
					from: value.from ? toDate(value.from) : undefined,
					to: value.to ? toDate(value.to) : undefined,
				}
			: undefined,
	);
	// Changing the word keeps the day: "between" starts its range there.
	const setOp = (next: 'between' | 'before' | 'after') => {
		if (value.kind !== 'date') return;
		const day = single ?? value.from ?? value.to;
		onChange(
			next === 'before'
				? { kind: 'date', op: next, to: day }
				: next === 'after'
					? { kind: 'date', op: next, from: day }
					: { kind: 'date', op: next, from: day },
		);
	};
	const options = $derived(filter.type === 'options' ? filter.options : []);
	const picked = $derived(
		value.kind === 'options' ? options.filter((o) => value.values.includes(o.value)) : [],
	);
	const toggle = (v: string) => {
		if (value.kind !== 'options') return;
		onChange({
			...value,
			values: value.values.includes(v) ? value.values.filter((x) => x !== v) : [...value.values, v],
		});
	};
	const focusOnMount = (el: HTMLElement) => {
		if (autoOpen) el.focus();
	};
	const presets = datePresets();
	const widthMotion = (): MotionProps => ({
		initial: false,
		animate: contentWidth === null ? undefined : { width: contentWidth + 6 },
		transition: reduceMotion() ? { duration: 0 } : spring.moderate,
	});
</script>

{#snippet textControl()}
	{#if value.kind === 'text' && textOp !== 'is empty' && textOp !== 'is not empty'}
		<!-- Hugs what's typed (the placeholder when empty). -->
		<input
			aria-label={`${label} ${textOp}`}
			{@attach focusOnMount}
			value={value.query}
			placeholder="text"
			oninput={(e) => value.kind === 'text' && onChange({ ...value, query: e.currentTarget.value })}
			class={cn(CHIP_FIELD, sizeClasses.field, '[field-sizing:content] max-w-48 min-w-6')}
		/>
	{/if}
{/snippet}

{#snippet numberControl()}
	{#if value.kind === 'number'}
		<span class="flex items-center gap-1">
			<input
				type="number"
				inputmode="decimal"
				aria-label={`${label} from`}
				{@attach focusOnMount}
				value={value.min ?? ''}
				placeholder="min"
				oninput={(e) =>
					value.kind === 'number' && onChange({ ...value, min: num(e.currentTarget.value) })}
				class={cn(CHIP_FIELD, sizeClasses.field, '[field-sizing:content] max-w-24 min-w-4')}
			/>
			<span class="text-muted-foreground">to</span>
			<input
				type="number"
				inputmode="decimal"
				aria-label={`${label} to`}
				value={value.max ?? ''}
				placeholder="max"
				oninput={(e) =>
					value.kind === 'number' && onChange({ ...value, max: num(e.currentTarget.value) })}
				class={cn(CHIP_FIELD, sizeClasses.field, '[field-sizing:content] max-w-24 min-w-4')}
			/>
		</span>
	{/if}
{/snippet}

{#snippet dateControl()}
	<!-- The chip's inner row, like its other parts: 2px inside its
	     border, so the date's fill sits where the word's does. The chip
	     springs to its content: no room held for a longer date. Typed like
	     the text chips' values, or picked. -->
	{#if dateOp === 'between'}
		<DatePicker
			mode="range"
			variant="ghost"
			{size}
			{presets}
			aria-label={`${label} between`}
			value={range}
			placeholder="any day"
			fitLabel
			typeable
			onValueChange={(next: DateRange | undefined) =>
				onChange({
					kind: 'date',
					op: 'between',
					from: next?.from ? toIsoDay(next.from) : undefined,
					to: next?.to ? toIsoDay(next.to) : undefined,
				})}
			class="h-full min-w-0"
		/>
	{:else}
		<DatePicker
			variant="ghost"
			{size}
			aria-label={`${label} ${dateOp}`}
			value={single ? toDate(single) : undefined}
			placeholder="any day"
			fitLabel
			typeable
			onValueChange={(next: Date | undefined) => {
				const day = next instanceof Date ? toIsoDay(next) : undefined;
				onChange(
					dateOp === 'before'
						? { kind: 'date', op: 'before', to: day }
						: { kind: 'date', op: 'after', from: day },
				);
			}}
			class="h-full min-w-0"
		/>
	{/if}
{/snippet}

{#snippet optionsControl()}
	{#if value.kind === 'options'}
		{@const values = value.values}
		<DropdownMenu {size} {open} onOpenChange={(next: boolean) => (open = next)}>
			<DropdownTrigger>
				{#snippet render(props)}
					<button
						{...props}
						bind:this={valueRef}
						type="button"
						aria-label={`${label} ${op} ${picked.length ? picked.map((o) => o.label).join(', ') : 'any'}`}
						class={cn(segment, 'max-w-56 cursor-pointer')}
					>
						<!-- One value reads in full, cut short when it's long; more
						     read as their dots and a count, so the chip keeps its
						     width. -->
						<span
							class={cn(
								'flex min-w-0 items-center gap-1.5',
								picked.length ? 'text-foreground' : 'text-muted-foreground',
							)}
						>
							{#if picked.length === 0}any{/if}
							{#if picked.length === 1}
								{#if picked[0].color}<BadgeDot color={picked[0].color} />{/if}
								<span class="min-w-0 truncate">{picked[0].label}</span>
							{/if}
							{#if picked.length > 1}
								{#if picked.some((o) => o.color)}
									<span class="flex shrink-0 items-center -space-x-0.5">
										{#each picked.slice(0, 4) as o (o.value)}
											{#if o.color}<BadgeDot color={o.color} />{/if}
										{/each}
									</span>
								{/if}
								<span class="shrink-0 whitespace-nowrap">{picked.length} items</span>
							{/if}
						</span>
					</button>
				{/snippet}
			</DropdownTrigger>
			<DropdownContent
				class="w-48"
				checkedIndices={options.flatMap((o, i) => (values.includes(o.value) ? [i] : []))}
			>
				{#each options as o, i (o.value)}
					{@const color = o.color}
					<!-- Options with a Badge color show its dot, as the cells do. -->
					{#snippet dot()}
						{#if color}<BadgeDot {color} />{/if}
					{/snippet}
					<MenuItem
						index={i}
						label={o.label}
						leading={color ? dot : undefined}
						checked={values.includes(o.value)}
						onSelect={() => toggle(o.value)}
					/>
				{/each}
			</DropdownContent>
		</DropdownMenu>
	{/if}
{/snippet}

<!-- The box springs to its content's measured width as the value
     changes (a pixel width, never "auto"): its parts sit in a max-content
     row the box clips while it catches up. -->
<span
	bind:this={boxRef}
	data-slot="data-table-filter"
	class={cn(
		// Field's border: `border-border` at rest, darker only while a text
		// field in it has focus. A menu trigger keeps focus after its menu
		// closes, so focus anywhere in the chip left it dark.
		'relative inline-flex max-w-full items-center overflow-hidden border border-border p-0.5 text-muted-foreground transition-colors duration-80',
		'data-typing:border-foreground/40',
		sizeClasses.control,
		sizeClasses.text,
		shape.input,
	)}
	style={motionStyle(widthMotion)}
	{@attach motion(widthMotion)}
	data-typing={typing || undefined}
	onfocusin={(e) => (typing = e.target instanceof HTMLInputElement)}
	onfocusout={() => (typing = false)}
	role="group"
	{...hover.handlers}
>
	<FluidHoverHighlight {hover} class={cn('z-0', innerRadius)} />
	<span bind:this={contentRef} class="inline-flex h-full w-max shrink-0 items-center">
		<!-- The column, then the word, the value and the ×, each a stop. -->
		<span
			class={cn(
				'relative z-[1] shrink-0 whitespace-nowrap text-foreground',
				compact ? 'pl-1.5' : 'pl-2',
			)}
		>
			{label}
		</span>
		{#if value.kind === 'text'}
			<OpMenu
				bind:triggerRef={verbRef}
				class={segment}
				{label}
				word={textOp}
				{size}
				ops={TEXT_OPS}
				current={textOp}
				onPick={(next) =>
					value.kind === 'text' && onChange({ ...value, op: next as DataTableTextOp })}
			/>
		{:else if value.kind === 'date'}
			<!-- The date filter's word is a menu of its own (between, before, after). -->
			<OpMenu
				bind:triggerRef={verbRef}
				class={segment}
				{label}
				word={dateOp}
				{size}
				ops={['between', 'before', 'after']}
				current={dateOp}
				onPick={(next) => setOp(next as 'between' | 'before' | 'after')}
			/>
		{:else if value.kind === 'options'}
			<OpMenu
				bind:triggerRef={verbRef}
				class={segment}
				{label}
				word={op}
				{size}
				ops={['is', 'is not']}
				current={negate ? 'is not' : 'is'}
				onPick={(next) =>
					value.kind === 'options' && onChange({ ...value, op: next as 'is' | 'is not' })}
			/>
		{:else}
			<span class={cn('relative z-[1] shrink-0 whitespace-nowrap', 'pl-1')}>{op}</span>
		{/if}
		{#if value.kind === 'options'}
			{@render optionsControl()}
		{:else if value.kind === 'date'}
			<!-- The DatePicker brings its own hover over its dates. -->
			<span class="relative z-[1] flex h-full min-w-0 items-center">{@render dateControl()}</span>
		{:else}
			<!-- The fields' label: a click anywhere in it types. Kept mounted
			     (hidden while "is empty" needs no text), so its hover stop stays
			     registered. -->
			<label
				bind:this={valueRef}
				class={cn(
					segment,
					'cursor-text',
					value.kind === 'text' && (textOp === 'is empty' || textOp === 'is not empty') && 'hidden',
				)}
			>
				{#if value.kind === 'text'}{@render textControl()}{:else}{@render numberControl()}{/if}
			</label>
		{/if}
		<Tooltip content="Remove filter">
			{#snippet children(props)}
				<button
					{...props}
					bind:this={clearRef}
					type="button"
					aria-label={`Remove the ${label} filter`}
					onclick={onRemove}
					class={cn(
						'relative z-[1] inline-flex h-full shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:text-foreground',
						'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
						compact ? 'w-6' : 'w-7',
						innerRadius,
					)}
				>
					<X size={sizeClasses.icon} strokeWidth={1.5} />
				</button>
			{/snippet}
		</Tooltip>
	</span>
</span>
