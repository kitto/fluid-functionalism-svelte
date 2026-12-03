<!-- Ported from mickadesign/fluid-functionalism registry/default/input-group.tsx @ 6c7bfa59 (InputField) -->
<script lang="ts">
	import { Field } from '@mattpilott/base-ui-svelte/field';
	import { useIcons } from '#lib/icon-context/index.js';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useInputGroup, type InputFieldProps } from './input-group.js';

	let {
		label,
		labelHidden,
		placeholder,
		icon: Icon,
		index,
		value = $bindable(),
		onChange,
		error,
		disabled,
		class: className,
		ref = $bindable(null),
		...props
	}: InputFieldProps = $props();

	let internalRef = $state<HTMLDivElement | null>(null);
	let inputRef = $state<HTMLElement | null>(null);
	const group = useInputGroup();
	let isFocused = $state(false);
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const icons = useIcons();
	const AlertIcon = $derived(icons['circle-alert']);

	useRegisterFluidHoverItem(
		() => group.registerItem,
		() => index,
		() => internalRef,
	);

	// Lit when nearest the pointer OR focused, so tabbing through the form
	// shows the same cue as hovering it.
	const isActive = $derived(group.activeIndex === index);
	const labelActive = $derived(isActive || isFocused);

	const handleFocus = () => {
		isFocused = true;
	};

	const handleBlur = () => {
		isFocused = false;
	};

	// The ring never moves at rest, like the Select trigger's border. Focus
	// darkens it to a neutral 40% and wins over the error tint while the
	// value is being fixed; hover only adds the fill.
	const ringClass = $derived(
		isFocused && !disabled ? 'ring-foreground/40' : error ? 'ring-destructive/50' : 'ring-border',
	);
	const bgClass = $derived(isActive && !isFocused && !disabled ? 'bg-hover' : 'bg-transparent');

	$effect(() => {
		const node = internalRef;
		ref = node;
		// React clears a forwarded ref on unmount.
		return () => {
			if (ref === node) ref = null;
		};
	});
</script>

<!-- Base UI Field wires the accessibility plumbing: Field.Label's htmlFor
     targets the control, Field.Error's generated id lands in the control's
     aria-describedby, and `invalid` drives aria-invalid / data-invalid. -->
<Field.Root
	bind:ref={internalRef}
	invalid={!!error}
	{disabled}
	class={cn(
		'flex flex-col gap-1 cursor-text',
		disabled && 'opacity-50 pointer-events-none',
		className,
	)}
>
	<!-- Label — sr-only when hidden so the field keeps its accessible
	     name and the htmlFor wiring. -->
	<Field.Label class={cn(labelHidden ? 'sr-only' : 'inline-grid', sizeClasses.text)}>
		<!-- An invisible semibold copy shares the grid cell and reserves the
		     bold width, so a heavier label never shifts the layout. -->
		<span
			class="col-start-1 row-start-1 invisible"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{label}
		</span>
		<span
			class={cn('col-start-1 row-start-1', error ? 'text-destructive' : 'text-muted-foreground')}
			style:font-variation-settings={fontWeights.normal}
		>
			{label}
		</span>
	</Field.Label>

	<!-- Input container -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		onmousedown={(e) => {
			// The old wrapper was one big <label>, so a click anywhere (icon,
			// padding) focused the input. Keep that, without disturbing the
			// input's own caret placement.
			if (e.target === inputRef) return;
			e.preventDefault();
			inputRef?.focus();
		}}
		class={cn(
			// Fixed height (was py-2 around the line box) so the field sits
			// exactly on the ladder's control height.
			`flex items-center ${sizeClasses.gap} ${shape.input} ${sizeClasses.px} ${sizeClasses.control} ring-1 ring-inset transition-[color,background-color,border-radius,box-shadow] duration-80`,
			bgClass,
			ringClass,
		)}
	>
		<!-- The icon wakes with the field: muted → foreground and stroke
		     1.5 → 2 over 80ms. -->
		{#if Icon}
			<Icon
				size={sizeClasses.icon}
				strokeWidth={labelActive ? 2 : 1.5}
				class={cn(
					'shrink-0 transition-[color,stroke-width] duration-80',
					labelActive ? 'text-foreground' : 'text-muted-foreground',
				)}
			/>
		{/if}
		<!-- Svelte: the primitive's `value` takes the typed text, and the field hands it on
		     through `bind:value` and onChange, for upstream's onChange(e.target.value). -->
		<Field.Control
			bind:ref={inputRef}
			type="text"
			{value}
			onValueChange={(next: string) => {
				value = next;
				onChange?.(next);
			}}
			onfocus={handleFocus}
			onblur={handleBlur}
			{placeholder}
			class={cn(
				'w-full rounded-none bg-transparent text-foreground placeholder:text-muted-foreground outline-none font-[inherit]',
				sizeClasses.field,
			)}
			style="font-variation-settings: {fontWeights.normal}"
			{...props}
		/>
	</div>

	<!-- Error message: `match` pins it visible while the controlled
	     `error` prop stands. Flush with the label above. -->
	{#if error}
		<Field.Error
			match
			class={cn('flex items-center text-destructive', sizeClasses.gap, sizeClasses.type.caption)}
			style="font-variation-settings: {fontWeights.normal}"
		>
			<AlertIcon size={compact ? 12 : 14} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
			{error}
		</Field.Error>
	{/if}
</Field.Root>
