<!-- Ported from mickadesign/fluid-functionalism registry/default/input-message.tsx @ d26eb157 (SuggestionRow) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';

	// ─── Suggestion row ───────────────────────────────────────────────────────
	// A suggested prompt in the listbox under the action bar. Registers itself
	// with the fluid-hover system in an effect (MenuItem's pattern — an
	// inline ref callback would re-register every render and keep the hook's
	// measurement pass from ever settling). The highlight itself is the parent's
	// sliding overlay, so the row only recolors its text when active.
	interface SuggestionRowProps {
		text: string;
		index: number;
		active: boolean;
		/** Show a ↓ keycap hint in the icon slot — the first row displays it while
		 *  no row is highlighted, signposting that ArrowDown enters the list. */
		keyHint: boolean;
		optionId: string;
		registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
		onSelect: () => void;
	}

	let { text, index, active, keyHint, optionId, registerItem, onSelect }: SuggestionRowProps =
		$props();

	const icons = useIcons();
	const EnterIcon = $derived(icons['corner-down-left']);
	const ArrowDownIcon = $derived(icons['arrow-down']);
	const sizeClasses = useSize();
	const compactStep = $derived(sizeClasses.variant === 'compact');
	let ref = $state<HTMLDivElement | null>(null);

	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus (focus stays in the textarea, which drives the list through aria-activedescendant) -->
<div
	bind:this={ref}
	id={optionId}
	role="option"
	aria-selected={active}
	onclick={onSelect}
	class={cn(
		'relative flex cursor-pointer items-center gap-2',
		// Text size mirrors the composer's textarea/placeholder (the rows
		// read as prompt candidates, not metadata); heights follow the
		// QueuedRow step ladder.
		compactStep
			? 'h-7 px-2 text-[length:var(--fs-subtitle-compact,13px)] leading-[var(--lh-subtitle-compact,18px)]'
			: 'h-8 px-2.5 text-[length:var(--fs-subtitle,14px)] leading-[var(--lh-subtitle,20px)]',
		'text-muted-foreground transition-colors duration-80',
		active && 'text-foreground',
	)}
	style:font-variation-settings={fontWeights.normal}
>
	<!-- py-1/-my-1 keeps truncate's overflow:hidden from clipping
	     ascenders/descenders outside the trimmed box. -->
	<span class="min-w-0 flex-1 truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1">
		{text}
	</span>
	<!-- One icon slot: ↵ on the highlighted row; on the first row a muted ↓
	     takes the same slot while nothing is highlighted, signposting the
	     keyboard path into the list. -->
	{#if !active && keyHint}
		<ArrowDownIcon
			size={13}
			class="shrink-0 text-muted-foreground transition-opacity duration-80"
		/>
	{:else}
		<EnterIcon
			size={13}
			class={cn('shrink-0 transition-opacity duration-80', active ? 'opacity-100' : 'opacity-0')}
		/>
	{/if}
</div>
