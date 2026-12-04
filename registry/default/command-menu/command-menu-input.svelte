<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenuInput) -->
<script lang="ts" module>
	import type { HTMLInputAttributes } from 'svelte/elements';
	import type { IconComponent } from '#lib/icon-context/index.js';

	// Svelte: React's `onChange` fires on every keystroke, which is `oninput` here, so `oninput`
	// is left out too: the field's own handler drives the query.
	export interface CommandMenuInputProps extends Omit<
		HTMLInputAttributes,
		'value' | 'defaultValue' | 'onchange' | 'oninput' | 'size'
	> {
		placeholder?: string;
		/** Leading icon. @default the search icon */
		icon?: IconComponent | null;
		ref?: HTMLInputElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize, fieldTouchClass } from '#lib/size-context/index.js';
	import { useCommandMenu, useCommandMenuDialog } from './command-menu.svelte.js';

	// ---------------------------------------------------------------------------
	// CommandMenuInput — the search field. Keeps focus; arrows and Enter act on
	// the list through aria-activedescendant.
	// ---------------------------------------------------------------------------

	let {
		class: className,
		placeholder = 'Type a command or search…',
		icon,
		onkeydown: onKeyDown,
		ref = $bindable(null),
		...props
	}: CommandMenuInputProps = $props();

	const icons = useIcons();
	const SearchIcon = $derived(icons.search);
	const Icon = $derived(icon === undefined ? SearchIcon : icon);
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const ctx = useCommandMenu();
	const activeIndex = $derived(ctx.activeIndex);
	const dialog = useCommandMenuDialog();

	const handleKeyDown = (e: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) => {
		onKeyDown?.(e);
		if (e.defaultPrevented) return;
		// Keys inside an IME composition belong to the composer: Enter commits
		// a candidate, the arrows pick one. (Safari reports the commit as
		// keyCode 229 after compositionend.)
		if (e.isComposing || e.keyCode === 229) return;
		const { query, rows, select, move, tabsRef, setQuery } = ctx;
		switch (e.key) {
			case 'ArrowLeft':
			case 'ArrowRight': {
				// With tabs under the field, ← and → switch tabs (wrapping) instead
				// of moving the caret. Modified presses keep their editing meaning —
				// Shift+Arrow in particular must still extend the selection.
				const tabs = tabsRef.current;
				if (!tabs || tabs.tabs.length === 0 || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey)
					return;
				e.preventDefault();
				const count = tabs.tabs.length;
				const current = tabs.tabs.findIndex((tab) => tab.value === tabs.value);
				const step = e.key === 'ArrowRight' ? 1 : -1;
				const next = ((current === -1 ? 0 : current) + step + count) % count;
				tabs.onValueChange(tabs.tabs[next].value);
				return;
			}
			case 'ArrowDown':
				e.preventDefault();
				move(1);
				return;
			case 'ArrowUp':
				e.preventDefault();
				move(-1);
				return;
			case 'Home':
				if (query !== '') return; // the caret's own Home
				e.preventDefault();
				move('first');
				return;
			case 'End':
				if (query !== '') return;
				e.preventDefault();
				move('last');
				return;
			case 'Enter': {
				e.preventDefault();
				const row = activeIndex === null ? undefined : rows[activeIndex];
				if (row) select(row);
				return;
			}
			case 'Escape':
				// In a dialog the shell closes on Escape. Inline, Escape clears
				// what was typed.
				if (dialog || query === '') return;
				e.preventDefault();
				setQuery('');
				return;
			default:
				return;
		}
	};

	const bindInput = (node: HTMLInputElement) => {
		ctx.setInput(node);
		ref = node;
		return () => {
			if (ctx.input === node) ctx.setInput(null);
			if (ref === node) ref = null;
		};
	};
</script>

<div
	data-slot="command-menu-input"
	class={cn(
		'group/command-input flex shrink-0 items-center',
		compact ? 'h-10 gap-2 px-3' : 'h-12 gap-2.5 px-4',
	)}
>
	{#if Icon}
		<Icon
			size={sizeClasses.icon}
			strokeWidth={1.5}
			class="shrink-0 text-muted-foreground transition-[color,stroke-width] duration-80 group-focus-within/command-input:text-foreground group-focus-within/command-input:stroke-[2]"
		/>
	{/if}
	<!-- rounded-none: the base :focus-visible rule hands focused elements
	     the shape radius, and a text input clips its caret to its corners. -->
	<!-- One notch above the rows' body size: the field is the palette's
	     title line. The line box keeps the caret in proportion. -->
	<input
		{@attach bindInput}
		type="text"
		role="combobox"
		aria-expanded="true"
		aria-controls={ctx.listId}
		aria-autocomplete="list"
		aria-activedescendant={activeIndex === null ? undefined : `${ctx.listId}-${activeIndex}`}
		autocomplete="off"
		autocorrect="off"
		spellcheck={false}
		value={ctx.query}
		{placeholder}
		oninput={(e) => ctx.setQuery(e.currentTarget.value)}
		onkeydown={handleKeyDown}
		class={cn(
			'min-w-0 flex-1 rounded-none bg-transparent text-foreground placeholder:text-muted-foreground outline-none font-[inherit]',
			compact
				? 'text-[length:var(--fs-subtitle-compact,13px)] leading-5'
				: 'text-[length:var(--fs-subtitle,14px)] leading-6',
			fieldTouchClass,
			className,
		)}
		{...props}
	/>
</div>
