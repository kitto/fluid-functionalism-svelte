<!-- Ported from mickadesign/fluid-functionalism registry/default/input.tsx @ 033f95e7 (Input) -->
<script lang="ts">
	import type { ChangeEventHandler } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { nestedRadius, useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { inputClasses, type InputProps } from './input.js';

	let {
		class: className,
		size,
		type = 'text',
		value = $bindable(),
		onchange,
		ref = $bindable(null),
		...props
	}: InputProps = $props();

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const icons = useIcons();
	const FileIcon = $derived(icons.file);
	const MinusIcon = $derived(icons.minus);
	const PlusIcon = $derived(icons.plus);
	// A file input's text ("No file chosen", then the file name) can't be
	// styled on its own, so the whole input reads muted until a file is
	// picked. The browser's button keeps full contrast throughout.
	let hasFile = $state(false);
	const isFile = $derived(type === 'file');
	const isNumber = $derived(type === 'number');

	// The stepper buttons sit inset like segmented tabs in their list: 28px
	// buttons 4px from the edge (24px, 2px compact), with corners nested
	// inside the field's.
	const stepInset = $derived(compact ? 2 : 4);
	const stepRadius = $derived(nestedRadius(shape.bgRadius, stepInset));

	const step = (direction: 1 | -1) => {
		const el = ref;
		if (!el || el.disabled || el.readOnly) return;
		if (el.step === 'any') {
			// stepUp/stepDown throw for step="any", so step by 1 within min and
			// max, through the native setter React's value tracking reads.
			// Svelte: a plain write; the input event below carries it to `bind:value`.
			const min = el.min === '' ? -Infinity : Number(el.min);
			const max = el.max === '' ? Infinity : Number(el.max);
			const next = Math.min(max, Math.max(min, (Number(el.value) || 0) + direction));
			el.value = String(next);
		} else if (direction === 1) el.stepUp();
		else el.stepDown();
		// stepUp/stepDown skip the value setter React tracks, so this input
		// event reaches onChange like a typed value would.
		el.dispatchEvent(new Event('input', { bubbles: true }));
	};

	// Svelte: a file input can't bind its value, so it doesn't get one. Upstream hands `value` to
	// the native input, which lets a caller clear the selection with `value=""`; this writes it
	// one way. The browser takes only the empty string on a file input.
	$effect(() => {
		const next = value;
		if (isFile && ref && next === '') ref.value = '';
	});

	const handleChange: ChangeEventHandler<HTMLInputElement> = (e) => {
		if (isFile) hasFile = !!e.currentTarget.files?.length;
		onchange?.(e);
	};

	// Svelte: the type-specific classes and the caller's, kept apart so each <input> below writes
	// the shared ones in its own cn() call.
	const typeClasses = $derived(
		cn(
			isFile && [
				// A file input lays its text out from the top, not centered like
				// a text input, so it gets the padding that puts the line where
				// text sits: (36 - 2 - 20) / 2 = 7px, (28 - 2 - 18) / 2 = 4px
				// compact. On the left it makes room for the icon: px + icon +
				// gap (12 + 16 + 8, 10 + 14 + 4 compact).
				compact ? 'py-1 pl-7' : 'py-[7px] pl-9',
				!hasFile && 'text-muted-foreground',
			],
			isNumber && [
				// The browser's spinner arrows give way to the stepper buttons.
				'[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
				// Room for both buttons, their inset and the gap before the text:
				// 4 + 28 + 28 + 8, 2 + 24 + 24 + 4 compact.
				compact ? 'pr-[54px]' : 'pr-[68px]',
			],
			className,
		),
	);
</script>

<!-- Svelte: a file input can't bind its value, so it gets its own element. -->
{#snippet input()}
	{#if isFile}
		<input
			bind:this={ref}
			type="file"
			data-slot="input"
			class={cn(
				inputClasses,
				shape.input,
				sizeClasses.control,
				sizeClasses.px,
				sizeClasses.field,
				typeClasses,
			)}
			style:font-variation-settings={fontWeights.normal}
			onchange={handleChange}
			{...props}
		/>
	{:else}
		<input
			bind:this={ref}
			bind:value
			{type}
			data-slot="input"
			class={cn(
				inputClasses,
				shape.input,
				sizeClasses.control,
				sizeClasses.px,
				sizeClasses.field,
				typeClasses,
			)}
			style:font-variation-settings={fontWeights.normal}
			onchange={handleChange}
			{...props}
		/>
	{/if}
{/snippet}

{#snippet stepButton(direction: 1 | -1)}
	{@const Icon = direction === 1 ? PlusIcon : MinusIcon}
	<!-- Arrow keys already step the focused input, so the buttons stay
	     out of the tab order and keep focus where it is. -->
	<button
		type="button"
		tabindex={-1}
		aria-label={direction === 1 ? 'Increase' : 'Decrease'}
		disabled={props.disabled || props.readonly}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => step(direction)}
		class={cn(
			'group/step flex shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none',
			'transition-colors duration-80 hover:bg-hover hover:text-foreground',
			'disabled:pointer-events-none',
			compact ? 'size-6' : 'size-7',
		)}
		style:border-radius="{stepRadius}px"
	>
		<Icon size={sizeClasses.icon} strokeWidth={1.5} aria-hidden="true" />
	</button>
{/snippet}

{#if isFile}
	<!-- Native inputs take no children, so the file icon sits beside the
	     input in a wrapper, over its left padding. -->
	<span data-slot="input-file" class="relative block w-full min-w-0">
		<FileIcon
			size={sizeClasses.icon}
			strokeWidth={1.5}
			aria-hidden="true"
			class={cn(
				'pointer-events-none absolute top-1/2 -translate-y-1/2 transition-colors duration-80',
				compact ? 'left-2.5' : 'left-3',
				hasFile ? 'text-foreground' : 'text-muted-foreground',
			)}
		/>
		{@render input()}
	</span>
{:else if isNumber}
	<span data-slot="input-number" class="relative block w-full min-w-0">
		{@render input()}
		<span class="absolute inset-y-0 flex items-center" style:right="{stepInset}px">
			{@render stepButton(-1)}
			{@render stepButton(1)}
		</span>
	</span>
{:else}
	{@render input()}
{/if}
