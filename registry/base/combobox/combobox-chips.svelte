<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ d26eb157 (ComboboxChips) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes } from 'svelte/elements';
	import { animate, motionValue } from 'motion';
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import {
		layoutPosition,
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';
	import FieldControls from './field-controls.svelte';
	import {
		chipRadius,
		chipRemoveClass,
		fieldButtonRadius,
		fieldVariants,
		itemLabel,
		itemValue,
		useComboboxContext,
		type ComboboxChipsProps,
		type ComboboxItemData,
	} from './combobox.js';

	let {
		class: className,
		variant,
		icon: Icon,
		placeholder = 'Search…',
		error,
		clearable = false,
		size,
		ref = $bindable(null),
		...props
	}: ComboboxChipsProps = $props();

	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const ctx = useComboboxContext();
	const { anchorRef } = ctx;

	/** Springs the chips field's height to the measured chip row stack (plus
	 *  `padY`, the field's vertical padding) as chips wrap and unwrap. The
	 *  height lives in a MotionValue driving an inline style, and for a reason:
	 *  the field must stay pinned at its old height through the reflow that
	 *  wraps a chip, or its auto height lands on the new row before any spring
	 *  can start and the growth snaps. First measure sets the pin; every later
	 *  one springs it. Measured (offsetHeight + ResizeObserver), never
	 *  `height: "auto"`: framer resolves "auto" from the element's *visual*
	 *  (transformed) size, so under a scaled ancestor (the /demo card) the
	 *  spring would overshoot. Layout metrics are transform-immune.
	 *  Svelte: `measure` is an attachment for the chip rows, and `pin` one that
	 *  writes the MotionValue to the field's inline height (React: `style`). */
	function useChipRowHeight(padY: () => number) {
		const height = motionValue<number | 'auto'>('auto');
		const measure: Attachment<HTMLDivElement> = (el) => {
			const measure = () => {
				if (el.offsetHeight <= 0) return;
				const target = el.offsetHeight + padY();
				if (height.get() === 'auto') height.set(target);
				else if (height.get() !== target) animate(height as never, target, spring.fast);
			};
			// The observer reports the row once on observing, before the next
			// paint: the first measure rides that. Read here instead, in the
			// ref, each field forced a layout of its own as it mounted (a table
			// of tag cells, one per row).
			const ro = new ResizeObserver(measure);
			ro.observe(el);
			return () => ro.disconnect();
		};
		const pin: Attachment<HTMLElement> = (el) => {
			const apply = (v: number | 'auto') => {
				if (v === 'auto') el.style.removeProperty('height');
				else el.style.height = `${v}px`;
			};
			apply(height.get());
			return height.on('change', apply);
		};
		return { measure, pin };
	}

	const { measure: measureChipRows, pin: pinHeight } = useChipRowHeight(() => (compact ? 8 : 12));

	// AnimatePresence initial={false}: chips there at mount show at once.
	const chipsPresence = presenceGroup();

	type ElementProps = { children?: Snippet } & Record<string, unknown>;
</script>

<!-- The field springs to the chip rows' measured height as they
     wrap and unwrap, instead of snapping a row taller or shorter. -->
{#snippet field({ children: fieldChildren, ...fieldProps }: ElementProps)}
	<div {...fieldProps as HTMLAttributes<HTMLDivElement>} {@attach pinHeight}>
		{@render fieldChildren?.()}
	</div>
{/snippet}

<div class="flex flex-col gap-1">
	<!-- Chips stamps no state attributes of its own (InputGroup does);
	     the field ladder and the chevron read these. -->
	<ComboboxPrimitive.Chips
		bind:ref={
			() => anchorRef.current, (node) => (anchorRef.current = node as HTMLDivElement | null)
		}
		render={field}
		data-disabled={ctx.disabled || undefined}
		data-popup-open={ctx.open || undefined}
		class={cn(
			fieldVariants({ variant }),
			// Grows with its chips. Rows top-align (`items-start`) so the
			// icon and controls hold the first line while chips wrap; the
			// vertical padding is exactly what centers one 24px (20px
			// compact) row inside the ladder height.
			'!items-start',
			compact ? 'min-h-7 py-1' : 'min-h-9 py-1.5',
			sizeClasses.gap,
			compact ? 'px-2' : 'px-2.5',
			compact ? 'min-w-[128px]' : 'min-w-[160px]',
			shape.input,
			error && 'ring-destructive/50 hover:ring-destructive/50 focus-within:ring-destructive/50',
			className,
		)}
	>
		{#if Icon}
			<!-- A row-height box keeps the icon centered on the first line. -->
			<span class={cn('flex shrink-0 items-center', compact ? 'h-5' : 'h-6')}>
				<Icon
					size={sizeClasses.icon}
					strokeWidth={1.5}
					class="shrink-0 text-muted-foreground transition-[color,stroke-width] duration-80 group-focus-within:text-foreground group-focus-within:stroke-[2]"
				/>
			</span>
		{/if}
		<div
			{@attach measureChipRows}
			{@attach chipsPresence.attach}
			class={cn(
				'relative flex min-w-0 flex-1 flex-wrap items-center gap-1',
				// A chip leads the field: the row pulls left so the chip sits
				// an even distance from every edge. The offset lives here, not
				// on the container's padding, so it can never be eased against
				// the chip's spring and drag the caret with it; the row snaps
				// instead, in the same frame as the chip. An icon keeps the full inset — it leads,
				// not the chip.
				!Icon && ctx.values.length > 0 && '-ml-1',
			)}
		>
			<ComboboxPrimitive.Value>
				{#snippet children(selected: ComboboxItemData[] | null)}
					<!-- Chips pop in and out on the fast tier and slide into
					     their new slots; an exiting chip is inert while it
					     fades, since the primitive has already dropped it.
					     popLayout lifts the exiting chip out of the flow at
					     once, so the field reflows immediately rather than
					     after the fade.
					     Svelte: `layoutPosition` for `layout` (a chip never changes
					     size), `pop` for popLayout, and the exit's pointerEvents is
					     set a frame after the outro starts, as motion applies an
					     instant exit value on its next frame. -->
					{#each selected ?? [] as item (itemValue(item))}
						{@const label = itemLabel(item)}
						{@const chipMotion = (): MotionProps => ({
							initial: chipsPresence.initial({ opacity: 0, scale: 0.9 }),
							animate: { opacity: 1, scale: 1 },
							transition: spring.fast,
						})}
						<!-- Grow from the left edge, where the typed text
						     just was — not from the middle of the chip. -->
						<span
							class="inline-flex max-w-full shrink-0"
							style={motionStyle(chipMotion, 'transform-origin: 0% 50% 0px')}
							{@attach motion(chipMotion)}
							{@attach layoutPosition(() => ({ transition: spring.fast }))}
							onoutrostart={(e) => {
								const node = e.currentTarget;
								requestAnimationFrame(() => (node.style.pointerEvents = 'none'));
							}}
							out:presence={{
								exit: { opacity: 0, scale: 0.9, transition: spring.fast.exit },
								pop: true,
							}}
						>
							<ComboboxPrimitive.Chip
								aria-label={label}
								class={cn(
									'inline-flex max-w-full shrink-0 items-center gap-0.5 bg-hover pl-2 pr-0.5 text-foreground outline-none',
									chipRadius[shape.variant],
									'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
									compact ? 'h-5' : 'h-6',
									typeClass('caption', compact ? 'compact' : 'default'),
								)}
							>
								<span class="truncate">{label}</span>
								<ComboboxPrimitive.ChipRemove
									aria-label={`Remove ${label}`}
									class={cn(
										chipRemoveClass,
										fieldButtonRadius[shape.variant],
										compact ? 'size-4' : 'size-5',
									)}
								>
									<XIcon size={compact ? 10 : 12} strokeWidth={2} />
								</ComboboxPrimitive.ChipRemove>
							</ComboboxPrimitive.Chip>
						</span>
					{/each}
					<!-- The field sizes to what is typed (`size` is the
					     intrinsic width; flex-auto grows it across the rest
					     of its row) so it stays beside the chips while it
					     fits and wraps only once the text no longer does.
					     It never animates: chips slide, the field snaps.
					     Animating it read as the placeholder sliding in from
					     the right when the last chip went. -->
					<span class="flex min-w-6 flex-auto">
						<ComboboxPrimitive.Input
							bind:ref
							size={Math.max(1, ctx.inputValue.length + 1)}
							placeholder={selected?.length ? undefined : placeholder}
							aria-invalid={!!error || undefined}
							class={cn(
								'w-full min-w-0 rounded-none bg-transparent text-foreground placeholder:text-muted-foreground outline-none font-[inherit]',
								sizeClasses.field,
								// Line box = row height, so the caret spans the chip
								// row. After the role: cn() keeps the later leading.
								compact ? 'h-5 leading-5' : 'h-6 leading-6',
							)}
							{...props as Record<string, unknown>}
						/>
					</span>
				{/snippet}
			</ComboboxPrimitive.Value>
		</div>
		<FieldControls {clearable} {compact} iconSize={sizeClasses.icon} />
	</ComboboxPrimitive.Chips>
	{#if error}
		<span
			class="text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-destructive pl-3"
			>{error}</span
		>
	{/if}
</div>
