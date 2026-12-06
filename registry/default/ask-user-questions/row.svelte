<!-- Ported from mickadesign/fluid-functionalism registry/default/ask-user-questions.tsx @ 033f95e7 (Row) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import type { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { pointerFocusRedirect } from './ask-user-questions.js';

	// ── Row sub-component ─────────────────────────────────────────

	interface RowProps {
		index: number;
		registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
		role: 'radio' | 'checkbox' | null;
		isSelected: boolean;
		tabIndex: number;
		onClick: () => void;
		onKeyDown?: (e: KeyboardEvent) => void;
		shape: ReturnType<typeof useShape>;
		chipContent: string | number;
		chipFilled: boolean;
		isMulti: boolean;
		ariaLabel?: string;
		'aria-checked'?: boolean;
		showArrow?: boolean;
		arrowIcon?: Snippet;
		onArrowClick?: () => void;
		/** Body content layout. "inline" keeps title + description on one line;
		 *  "stacked" puts description below the title with extra vertical padding. */
		bodyLayout?: 'inline' | 'stacked';
		/** Anchor the chip to the first line of the body instead of vertically
		 *  centering it on the row. Use when the body can grow taller than one
		 *  line (Other row's textarea, stacked title + description, or any
		 *  wrapping content) — otherwise the chip drifts toward the middle of a
		 *  tall row and stops reading as a marker for the row's title. */
		topAlign?: boolean;
		/** Mirrors the per-question `chipPosition`. "left" moves the chip to
		 *  the leading edge of the row; the trailing arrow slot still sits on
		 *  the right. Defaults to "right". */
		chipPosition?: 'left' | 'right';
		/** Hidden sr-only Base UI Radio/Checkbox primitive that binds the row to
		 *  its Radio.Group / Checkbox.Group parent. Kept out of the a11y tree
		 *  (aria-hidden) and the tab order (tabIndex -1) — the visible wrapper is
		 *  the radio/checkbox as far as AT and keyboard users are concerned. */
		hiddenControl?: Snippet;
		children: Snippet;
	}

	let {
		index,
		registerItem,
		role,
		isSelected,
		tabIndex,
		onClick,
		onKeyDown,
		shape,
		chipContent,
		chipFilled,
		isMulti,
		ariaLabel,
		showArrow,
		arrowIcon,
		onArrowClick,
		bodyLayout = 'inline',
		topAlign = false,
		chipPosition = 'right',
		hiddenControl,
		children,
		...aria
	}: RowProps = $props();

	let rowRef = $state<HTMLDivElement | null>(null);
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => rowRef,
	);
	const arrowMotion = (): MotionProps => ({
		initial: { opacity: 0, scale: 0.6 },
		animate: { opacity: 1, scale: 1 },
		transition: {
			...spring.fast,
			opacity: { duration: 0.08 },
		},
	});
</script>

<!-- The arrow keeps the same animation regardless of which slot it lands
     in — pull it out so the chip-on-right (overlay) and chip-on-left
     (separate right slot) paths can reuse the exact same element. -->
{#snippet arrowOverlay()}
	{#if showArrow}
		<span
			aria-hidden={!onArrowClick}
			role={onArrowClick ? 'button' : undefined}
			onclick={onArrowClick
				? (e) => {
						e.stopPropagation();
						onArrowClick();
					}
				: undefined}
			class={cn(
				'absolute inset-0 inline-flex items-center justify-center bg-foreground text-background',
				shape.bg,
				onArrowClick && 'cursor-pointer',
			)}
			style={motionStyle(arrowMotion)}
			{@attach motion(arrowMotion)}
			out:presence={{
				exit: {
					opacity: 0,
					scale: 0.6,
					transition: spring.fast.exit,
				},
			}}
		>
			{@render arrowIcon?.()}
		</span>
	{/if}
{/snippet}

<!-- The chip "slot" is a fixed 28×28 cell holding the chip number/circle.
     When topAlign is on, the slot floats up so the chip's vertical centre
     lines up with the centre of a body-role (13px / 18px) first line
     (line-height ≈ 18px → centre 9px; chip centre 14px → diff 5px).
     Stacked rows pair a title with a description, so we add 4px of
     breathing room back on top (effective shift -1px) — that lands the
     chip near the title's baseline rather than its optical centre, which
     reads as "row marker" instead of "title label" when descriptions wrap.
     The arrow overlay only co-renders here when `chipPosition === "right"`
     — in chip-on-left mode the arrow has its own right-edge slot so the
     chip stays visible while the submit affordance lives where users
     expect it (the trailing end of the row). -->
{#snippet chipSlot()}
	<span
		class={cn(
			'shrink-0 relative inline-flex items-center justify-center',
			compact ? 'w-6 h-6' : 'w-7 h-7',
			topAlign && (bodyLayout === 'stacked' ? '-mt-[1px]' : '-mt-[5px]'),
		)}
	>
		<span
			aria-hidden="true"
			class={cn(
				'absolute inline-flex items-center justify-center text-[length:var(--fs-micro,11px)] leading-[var(--lh-micro,14px)] transition-[opacity,font-variation-settings] duration-80',
				compact ? 'w-[18px] h-[18px]' : 'w-5 h-5',
				isMulti && shape.bg,
				isMulti
					? chipFilled
						? 'bg-foreground text-background'
						: 'border border-border text-muted-foreground'
					: chipFilled
						? 'text-foreground'
						: 'text-muted-foreground',
				// Only fade the chip when it shares a slot with the arrow — for
				// chip-on-left the arrow has its own slot on the right, so the
				// chip stays in place.
				chipPosition === 'right' && showArrow && 'opacity-0',
			)}
			style:font-variation-settings={chipFilled ? fontWeights.semibold : fontWeights.normal}
		>
			{chipContent}
		</span>
		{#if chipPosition === 'right'}{@render arrowOverlay()}{/if}
	</span>
{/snippet}

<!-- Right-edge arrow slot — only used when the chip is on the LEFT and
     the row can show an arrow (single-select only; in multi-select
     showArrow is always false and there's nothing to anchor here). Mirrors
     the chip slot's stacked-vs-inline shift so both end markers stay on
     the same horizontal line at all times. -->
{#snippet rightArrowSlot()}
	{#if chipPosition === 'left' && !isMulti}
		<span
			class={cn(
				'shrink-0 w-7 h-7 relative inline-flex items-center justify-center',
				topAlign && (bodyLayout === 'stacked' ? '-mt-[1px]' : '-mt-[5px]'),
			)}
		>
			{@render arrowOverlay()}
		</span>
	{/if}
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={rowRef}
	data-fluid-hover-index={index}
	data-state={isSelected ? 'checked' : 'unchecked'}
	role={role ?? undefined}
	aria-checked={role === 'radio' || role === 'checkbox' ? !!aria['aria-checked'] : undefined}
	aria-label={ariaLabel}
	tabindex={tabIndex}
	onmousedown={(e) => {
		// A click landing on the hidden sr-only primitive would natively
		// focus it (nearest focusable ancestor of the click target), after
		// which keyboard nav dead-zones on an invisible control. Prevent the
		// native focus move (click still fires) and land focus on the row
		// instead. Skip genuinely interactive children — the Other row's
		// textarea must keep taking focus from clicks.
		const interactive = (e.target as HTMLElement).closest(
			'button:not([tabindex="-1"]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
		);
		if (interactive && interactive !== e.currentTarget) return;
		e.preventDefault();
		// Flag the redirect so the rows container's onFocus knows this focus
		// came from a pointer, not the keyboard — the browser can't tell
		// (script focus() reads as :focus-visible) and would draw the ring.
		pointerFocusRedirect.current = true;
		try {
			e.currentTarget.focus();
		} finally {
			pointerFocusRedirect.current = false;
		}
	}}
	onclick={onClick}
	onkeydown={onKeyDown}
	class={cn(
		'relative z-10 flex cursor-pointer select-none outline-none',
		// Tighter gap when the chip sits on the left — it reads as a
		// leading list marker, so coupling it close to the title looks
		// more intentional than the larger right-side gap (where the
		// chip is a trailing affordance instead).
		chipPosition === 'left' ? 'gap-2' : 'gap-3',
		// items-start when the body may exceed one line (stacked layouts,
		// multi-line textareas) so the chip tracks the first line instead
		// of sliding to the row's vertical centre. When topAlign is OFF,
		// items-center keeps a 1-line row visually centred — that's why
		// the Other row defers topAlign until its textarea actually wraps.
		topAlign ? 'items-start' : 'items-center',
		bodyLayout === 'stacked'
			? compact
				? 'min-h-12 py-1.5'
				: 'min-h-14 py-2'
			: compact
				? 'min-h-8 py-1'
				: 'min-h-10 py-1.5',
		// Mirror the horizontal padding based on chip side so the row
		// reads visually balanced in both orientations. For chip-on-left
		// + multi-select there's no right slot, so widen the right padding
		// to match the chip-on-right's 12px / 6px asymmetry mirrored.
		chipPosition === 'left' ? (isMulti ? 'pl-1.5 pr-3' : 'pl-1.5 pr-1.5') : 'pl-3 pr-1.5',
		shape.item,
	)}
>
	<!-- Selected background is drawn at the container level so contiguous
	     selections can merge into a single block (see AskUserQuestions's
	     selectedGroups / merged-bg block). Row keeps z-10 to sit above it. -->

	{#if chipPosition === 'left'}{@render chipSlot()}{/if}

	<!-- Body — fills row -->
	<span
		class={cn(
			'min-w-0 flex-1',
			sizeClasses.text,
			bodyLayout === 'stacked' ? 'flex flex-col gap-0.5' : 'inline-flex items-center gap-0',
		)}
	>
		{@render children()}
	</span>

	{#if chipPosition === 'right'}{@render chipSlot()}{:else}{@render rightArrowSlot()}{/if}

	<!-- Hidden Base UI Radio/Checkbox primitive (see RowProps) — rendered
	     last so it never disturbs the flex layout of chip/body/arrow. -->
	{@render hiddenControl?.()}
</div>
