<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (RestTags) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { REST_CHIP_RADIUS } from './data-table.svelte.js';

	/** The tags editor at rest, drawn plainly: each chip with its ✕ (a glyph
	 *  until the editor wakes, which the pointer does on its way in) and the
	 *  field's tab stop after them. */
	let {
		tags,
		label,
		placeholder,
		compact,
		rest,
	}: {
		tags: string[];
		label: string;
		placeholder?: string;
		compact: boolean;
		rest: { onfocus: () => void; onclick: () => void };
	} = $props();

	const shape = useShape();
	const sizeClasses = useSize();
	const icons = useIcons();
	const XIcon = $derived(icons.x);
</script>

<div
	class={cn(
		'flex w-full min-w-0 cursor-text !items-start',
		compact ? 'min-h-7 px-2 py-1' : 'min-h-9 px-2.5 py-1.5',
	)}
>
	<div
		class={cn(
			'relative flex min-w-0 flex-1 flex-wrap items-center gap-1',
			tags.length > 0 && '-ml-1',
		)}
	>
		{#each tags as tag (tag)}
			<span class="inline-flex max-w-full shrink-0">
				<span
					class={cn(
						'inline-flex max-w-full shrink-0 items-center gap-0.5 bg-hover pl-2 pr-0.5 text-foreground',
						REST_CHIP_RADIUS[shape.variant],
						compact ? 'h-5' : 'h-6',
						typeClass('caption', compact ? 'compact' : 'default'),
					)}
				>
					<span class="truncate">{tag}</span>
					<!-- A press here before the editor is awake removes this tag. -->
					<span
						aria-hidden="true"
						data-rest-remove={tag}
						class={cn(
							'flex shrink-0 items-center justify-center text-muted-foreground',
							compact ? 'size-4' : 'size-5',
						)}
					>
						<XIcon size={compact ? 10 : 12} strokeWidth={2} />
					</span>
				</span>
			</span>
		{/each}
		<span
			role="combobox"
			tabindex={0}
			aria-label={label}
			aria-expanded={false}
			aria-haspopup="listbox"
			{...rest}
			class={cn(
				'flex min-w-6 flex-auto overflow-hidden whitespace-nowrap text-muted-foreground outline-none',
				sizeClasses.field,
				compact ? 'h-5 leading-5' : 'h-6 leading-6',
			)}
		>
			{tags.length === 0 ? placeholder : null}
		</span>
	</div>
</div>
