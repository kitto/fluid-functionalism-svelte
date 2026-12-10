<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ d26eb157 (FieldError) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { FieldErrorProps } from './field.js';

	let {
		class: className,
		errors,
		id,
		ref = $bindable(null),
		children,
		...props
	}: FieldErrorProps = $props();

	const sizeClasses = useSize();
	const icons = useIcons();
	const AlertIcon = $derived(icons['circle-alert']);
	const autoId = $props.id();
	const compact = $derived(sizeClasses.variant === 'compact');

	const messages = $derived([
		...new Set((errors ?? []).map((e) => e?.message).filter((m): m is string => !!m)),
	]);

	// `{cond && "msg"}` hands over false; only real content stands in for
	// the errors array.
	// Svelte: children is a snippet or nothing, so any snippet is real content.
	const hasChildren = $derived(children != null);
</script>

{#if hasChildren || messages.length > 0}
	<div
		bind:this={ref}
		id={id ?? autoId}
		role="alert"
		data-slot="field-error"
		class={cn(
			'flex items-start text-destructive',
			sizeClasses.gap,
			sizeClasses.type.caption,
			className,
		)}
		style:font-variation-settings={fontWeights.normal}
		{...props}
	>
		<!-- 14px glyph on a 16px line (12 on 14 compact): 1px down centers it
		     on the first line, so a wrapped or listed message stays aligned. -->
		<AlertIcon
			size={compact ? 12 : 14}
			strokeWidth={1.75}
			class="mt-px shrink-0"
			aria-hidden="true"
		/>
		<div class="min-w-0">
			{#if hasChildren}
				{@render children?.()}
			{:else if messages.length > 1}
				<ul class="m-0 flex list-none flex-col gap-1 p-0">
					{#each messages as m (m)}
						<li>{m}</li>
					{/each}
				</ul>
			{:else}
				{messages[0]}
			{/if}
		</div>
	</div>
{/if}
