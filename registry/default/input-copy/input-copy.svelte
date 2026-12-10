<!-- Ported from mickadesign/fluid-functionalism registry/default/input-copy.tsx @ d26eb157 (InputCopy) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// InputCopy shows a value and copies it on click. The whole row is one
	// <button>: hovering it tints the value and thickens the icon, so the full
	// value reads as the click target, not just the icon. 2 variants: "icon"
	// (copy icon with a tooltip) and "button" (icon plus a Copy label). Either
	// way the result shows in place for 2000ms: a check that draws itself, or a
	// red × when the copy fails.
	// ---------------------------------------------------------------------------
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { spring } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import type { InputCopyProps } from './input-copy.js';

	let {
		value,
		label,
		onCopy,
		disabled,
		variant = 'icon',
		align = 'right',
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: InputCopyProps = $props();

	type Status = 'idle' | 'copied' | 'error';

	const icons = useIcons();
	const CopyIcon = $derived(icons.copy);
	// "copied" and "error" both occupy the same animation slot on the button
	let status = $state<Status>('idle');
	// Keys the check and × glyphs. Copying again while "Copied" still shows
	// mounts a fresh glyph, so the draw replays instead of nothing happening.
	let copyCount = $state(0);
	// "idle" = normal tooltip behavior, "copied" = force open, "suppressed" = force closed
	let tooltipState = $state<'idle' | 'copied' | 'suppressed'>('idle');
	let timeout: ReturnType<typeof setTimeout> | null = null;
	let tooltipVisible = false;
	let tooltipWasVisible = false;
	const shape = useShape();
	const sizeClasses = useSize(() => size);
	// The row's height comes from the padded children, so the paddings step
	// down with the ladder (py-2 → 36px total, py-1 → 28px).
	const rowPy = $derived(sizeClasses.variant === 'compact' ? 'py-1' : 'py-2');

	// Associate the visible label with the button: the button's accessible
	// name reads "Copy <label>" (its own state label + the field label).
	const generatedId = $props.id();
	const labelId = $derived(label ? `${generatedId}-label` : undefined);
	const buttonId = `${generatedId}-button`;

	const handlePointerDown = () => {
		// Capture tooltip visibility before the tooltip closes on pointer down
		tooltipWasVisible = tooltipVisible;
	};

	// execCommand fallback for when the async Clipboard API is unavailable or
	// denied (insecure context, permissions policy) — copies via a temporary
	// off-screen textarea.
	const copyViaExecCommand = () => {
		const textarea = document.createElement('textarea');
		textarea.value = value;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.opacity = '0';
		// 16px: iOS Safari zooms the page into a focused field set smaller,
		// and select() can focus this one.
		textarea.style.fontSize = '16px';
		document.body.appendChild(textarea);
		textarea.select();
		// iOS Safari's select() only moves the caret to the end; the explicit
		// range is what selects the text there, so the copy isn't empty.
		textarea.setSelectionRange(0, textarea.value.length);
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			ok = false;
		}
		document.body.removeChild(textarea);
		return ok;
	};

	const handleCopy = async () => {
		if (disabled) return;
		let ok = true;
		try {
			await navigator.clipboard.writeText(value);
		} catch {
			ok = copyViaExecCommand();
		}
		status = ok ? 'copied' : 'error';
		copyCount += 1;
		// The tooltip says "Copied" only if it was already showing when the
		// press began. Otherwise it stays shut: a click never summons a tooltip
		// the user wasn't reading.
		tooltipState = tooltipWasVisible ? 'copied' : 'suppressed';
		if (ok) onCopy?.();
		// A new copy restarts the 2000ms window. When it ends, the tooltip
		// stays suppressed until the pointer leaves and comes back, so it
		// doesn't reopen as "Copy to clipboard" right under a resting cursor.
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(() => {
			status = 'idle';
			tooltipState = 'suppressed';
		}, 2000);
	};

	const handleTooltipOpenChange = (open: boolean) => {
		tooltipVisible = open;
	};

	$effect(() => () => {
		if (timeout) clearTimeout(timeout);
	});

	// Re-entering the row re-arms the normal 500ms hover tooltip; leaving it
	// closes a "Copied" tooltip with the pointer.
	const handleMouseEnter = () => {
		if (tooltipState === 'suppressed') tooltipState = 'idle';
	};

	const handleMouseLeave = () => {
		if (tooltipState === 'copied') tooltipState = 'suppressed';
	};

	// A wait-mode swap on spring.fast: the copy icon shrinks out to 0.8
	// before the result grows in from 0.6, then the check or × strokes draw
	// themselves (pathLength 0 → 1 in 0.08s). Strokes go 1.5 → 2 on hover
	// over 80ms, with the rest of the row.
	// Svelte: AnimatePresence mode="wait" initial={false}. The glyph on screen is `shown`; when
	// the status's key moves on, it plays its exit and only then gives way to the new one. A
	// key that comes back while its glyph is leaving keeps that glyph and animates it back.
	const targetKey = $derived(
		status === 'error' ? `error-${copyCount}` : status === 'copied' ? `check-${copyCount}` : 'copy',
	);
	let shown = $state<{ key: string; status: Status }>({ key: 'copy', status: 'idle' });
	const leaving = $derived(shown.key !== targetKey);
	// The first glyph mounts with the group and shows at once (initial={false}).
	let swapped = false;
	const exited = () => {
		swapped = true;
		shown = { key: targetKey, status };
	};
	const swap = () =>
		motion(() =>
			leaving
				? {
						animate: { opacity: 0, scale: 0.8 },
						transition: spring.fast,
						onAnimationComplete: exited,
					}
				: {
						initial: swapped ? { opacity: 0, scale: shown.status === 'idle' ? 0.8 : 0.6 } : false,
						animate: { opacity: 1, scale: 1 },
						transition: spring.fast,
					},
		);
	const draw = () =>
		motion(() => ({
			initial: { pathLength: 0 },
			animate: { pathLength: 1, transition: { duration: 0.08, ease: 'easeOut' } },
		}));

	const ariaLabel = $derived(
		status === 'copied'
			? 'Copied'
			: status === 'error'
				? 'Copy failed'
				: label
					? 'Copy'
					: 'Copy to clipboard',
	);
</script>

{#snippet glyph(d: string, strokeWidth?: number)}
	<svg
		width={14}
		height={14}
		viewBox="2 4 20 16"
		fill="none"
		stroke="currentColor"
		stroke-width={strokeWidth}
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path {d} {@attach draw()} />
	</svg>
{/snippet}

{#snippet iconSwitch()}
	{#key shown.key}
		{#if shown.status === 'error'}
			<span
				class="flex items-center justify-center text-destructive [&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 group-hover:[&_svg]:stroke-[2]"
				{@attach swap()}
			>
				{@render glyph('M9 9L15 15M15 9L9 15')}
			</span>
		{:else if shown.status === 'copied'}
			<span
				class="flex items-center justify-center [&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 group-hover:[&_svg]:stroke-[2]"
				{@attach swap()}
			>
				{@render glyph('M6 12L10 16L18 8')}
			</span>
		{:else}
			<span class="flex items-center justify-center" {@attach swap()}>
				<CopyIcon
					size={14}
					strokeWidth={1.5}
					class="transition-[stroke-width] duration-80 group-hover:stroke-[2]"
				/>
			</span>
		{/if}
	{/key}
{/snippet}

{#snippet actionElement()}
	{#if variant === 'button'}
		<span
			class={cn(
				'shrink-0 flex items-center gap-1.5 px-1.5 transition-colors duration-80',
				rowPy,
				sizeClasses.text,
				'text-muted-foreground group-hover:text-foreground',
			)}
			style:font-variation-settings={fontWeights.normal}
		>
			{#key shown.key}
				{#if shown.status === 'error'}
					<span class="flex items-center gap-1.5 text-destructive" {@attach swap()}>
						<span class="flex items-center justify-center">
							{@render glyph('M9 9L15 15M15 9L9 15', 2)}
						</span>
						<!-- The invisible "Copied" shares the grid cell with every label
						     (Copy, Copied, Failed), so the swap never changes the row's
						     width. -->
						<span class="select-none inline-grid text-left">
							<span class="col-start-1 row-start-1 invisible" aria-hidden="true">Copied</span>
							<span class="col-start-1 row-start-1">Failed</span>
						</span>
					</span>
				{:else if shown.status === 'copied'}
					<span class="flex items-center gap-1.5" {@attach swap()}>
						<span class="flex items-center justify-center">
							{@render glyph('M6 12L10 16L18 8', 2)}
						</span>
						<span class="select-none inline-grid text-left">
							<span class="col-start-1 row-start-1 invisible" aria-hidden="true">Copied</span>
							<span class="col-start-1 row-start-1">Copied</span>
						</span>
					</span>
				{:else}
					<span class="flex items-center gap-1.5" {@attach swap()}>
						<span class="flex items-center justify-center">
							<CopyIcon
								size={14}
								strokeWidth={1.5}
								class="transition-[stroke-width] duration-80 group-hover:stroke-[2]"
							/>
						</span>
						<span class="select-none inline-grid text-left">
							<span class="col-start-1 row-start-1 invisible" aria-hidden="true">Copied</span>
							<span class="col-start-1 row-start-1">Copy</span>
						</span>
					</span>
				{/if}
			{/key}
		</span>
	{:else}
		<span
			class={cn(
				'shrink-0 px-1.5 transition-colors duration-80',
				rowPy,
				'text-muted-foreground group-hover:text-foreground',
			)}
		>
			{@render iconSwitch()}
		</span>
	{/if}
{/snippet}

<!-- select-none: a press copies instead of starting a text selection. On
     hover a <mark> tints the whole value, so it reads as what gets copied. -->
{#snippet valueElement()}
	<span
		class={cn(
			'flex-1 min-w-0 text-left text-foreground font-mono select-none truncate',
			sizeClasses.text,
			rowPy,
			align === 'left' ? 'pl-1' : 'pl-0',
		)}
		style:font-variation-settings={fontWeights.normal}
	>
		<mark
			class="bg-transparent text-foreground transition-colors duration-80 group-hover:bg-[color-mix(in_oklab,var(--fluid-accent,#6B97FF)_20%,transparent)] group-hover:text-foreground"
		>
			{value}
		</mark>
	</span>
{/snippet}

<!-- Svelte: the Tooltip's trigger props come in as `triggerProps`; the button's own pointerdown
     and click run first, then the Tooltip's, as Radix's Slot chains them. -->
{#snippet button(triggerProps: Record<string, unknown> = {})}
	{@const onTriggerPointerDown = triggerProps.onpointerdown as
		((e: PointerEvent) => void) | undefined}
	{@const onTriggerClick = triggerProps.onclick as ((e: MouseEvent) => void) | undefined}
	<button
		{...triggerProps}
		id={buttonId}
		type="button"
		onpointerdown={(e) => {
			handlePointerDown();
			onTriggerPointerDown?.(e);
		}}
		onclick={(e) => {
			void handleCopy();
			onTriggerClick?.(e);
		}}
		{disabled}
		aria-label={ariaLabel}
		aria-labelledby={label ? `${buttonId} ${labelId}` : undefined}
		class={cn(
			triggerProps.class as string | undefined,
			'group flex items-center w-full cursor-pointer outline-none transition-[color,background-color,border-radius,box-shadow] duration-80',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			shape.input,
		)}
	>
		{#if align === 'left'}
			{@render actionElement()}{@render valueElement()}
		{:else}
			{@render valueElement()}{@render actionElement()}
		{/if}
	</button>
{/snippet}

<div
	bind:this={ref}
	class={cn('flex flex-col gap-0.5', disabled && 'opacity-50 pointer-events-none', className)}
	onmouseenter={handleMouseEnter}
	onmouseleave={handleMouseLeave}
	{...props}
>
	{#if label}
		<span
			id={labelId}
			class={cn('text-muted-foreground', sizeClasses.text, align === 'left' ? 'pl-1' : 'pl-0')}
			style:font-variation-settings={fontWeights.normal}
		>
			{label}
		</span>
	{/if}
	{#if variant === 'icon'}
		<Tooltip
			content={tooltipState === 'idle'
				? 'Copy to clipboard'
				: status === 'error'
					? 'Copy failed'
					: 'Copied'}
			delayDuration={500}
			sideOffset={2}
			forceOpen={tooltipState === 'copied'
				? true
				: tooltipState === 'suppressed'
					? false
					: undefined}
			onOpenChange={handleTooltipOpenChange}
		>
			{#snippet children(triggerProps)}{@render button(triggerProps)}{/snippet}
		</Tooltip>
	{:else}
		{@render button()}
	{/if}
</div>
