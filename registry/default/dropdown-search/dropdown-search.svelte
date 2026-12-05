<!-- Ported from mickadesign/fluid-functionalism registry/default/dropdown-search.tsx @ 033f95e7 (DropdownSearch) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useSurface } from '#lib/surface-context/index.js';
	import { SURFACE_BG } from '#lib/surface-classes.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { menuRows, rowsBox, useDropdownSearchHostContext } from './dropdown-search.svelte.js';

	// Svelte: React's `onChange` fires on every keystroke, which is `oninput` here, so `oninput` is
	// left out too: the field's own handler drives `onValueChange`.
	export interface DropdownSearchProps extends Omit<
		HTMLInputAttributes,
		'value' | 'onchange' | 'oninput' | 'size' | 'defaultValue'
	> {
		/** The query. Filter the MenuItems you render against it. */
		value: string;
		onValueChange: (value: string) => void;
		placeholder?: string;
		/** Reset the query to "" when the popup closes (the field unmounts with
		 *  it), so the menu reopens unfiltered. @default true */
		clearOnClose?: boolean;
		/** Take focus when the popup opens. @default true */
		autoFocus?: boolean;
		ref?: HTMLInputElement | null;
	}

	let {
		value,
		onValueChange,
		placeholder = 'Search…',
		clearOnClose = true,
		autoFocus = true,
		class: className,
		onkeydown: onKeyDown,
		ref = $bindable(null),
		...props
	}: DropdownSearchProps = $props();

	const icons = useIcons();
	const SearchIcon = $derived(icons.search);
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const host = useDropdownSearchHostContext();
	// Outside a popup host (an inline panel) the field is simply open.
	const open = $derived(host?.open ?? true);
	// The popup surface, painted explicitly: rows scroll underneath the sticky
	// field, and the field's parent is often a display:contents group (the
	// menu's radio group) that `bg-inherit` would resolve to transparent.
	const surface = $derived.by(useSurface());
	const shape = usePopupShape();
	let inputRef = $state<HTMLInputElement | null>(null);

	// Svelte: props are read live, so the handle and the cleanups read `value`,
	// `onValueChange`, `clearOnClose` and `autoFocus` directly (React keeps
	// refs refreshed after each commit), without tracking them.
	const latest = () => untrack(() => ({ value, onValueChange, clearOnClose, autoFocus }));

	// No results keeps the height the last results showed (what was on
	// screen of it, not what scrolled), so DropdownEmpty sits where the rows
	// were and the menu doesn't jump on each keystroke into and out of an
	// empty query. The height is read as a key is typed, while the layout
	// is still clean; after a commit only the rows are counted (no layout
	// read), so a commit that isn't a keystroke (the menu closing, the page
	// re-rendering around it) never forces the page's layout.
	let shownHeight = 0;
	let list: HTMLElement | null = null;
	let held = false;
	const recordShownHeight = () => {
		if (held) return;
		list ??= rowsBox(inputRef);
		if (!list || menuRows(inputRef).length === 0) return;
		const viewport = list.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
		shownHeight = Math.min(list.offsetHeight, viewport?.clientHeight ?? Infinity);
	};
	// Svelte: upstream runs this after every commit. The rows change with the
	// query, so this runs after each change of `value`, once the DOM is updated.
	$effect(() => {
		void value;
		const empty = menuRows(inputRef).length === 0;
		if (empty === held) return;
		if (!list) return;
		if (!empty) {
			list.style.minHeight = '';
			held = false;
		} else if (shownHeight) {
			list.style.minHeight = `${shownHeight}px`;
			held = true;
		}
	});

	$effect(() => {
		if (!host) return;
		return host.register({
			get input() {
				return inputRef;
			},
			get autoFocus() {
				return latest().autoFocus;
			},
			append: (text) => {
				recordShownHeight();
				const { value, onValueChange } = latest();
				onValueChange(value + text);
			},
			deleteBackward: () => {
				recordShownHeight();
				const { value, onValueChange } = latest();
				onValueChange(value.slice(0, -1));
			},
		});
	});

	// On every open (mount, or a reopen while the popup was still playing
	// its exit): reset the query so the list starts unfiltered, then take
	// focus. The popup's own initial focus (first row on a keyboard open,
	// the panel on a pointer open) is queued a frame after mount; the field
	// takes over one frame later so a menu with a search opens ready to type.
	$effect(() => {
		if (!open) return;
		const current = latest();
		if (current.clearOnClose && current.value !== '') {
			current.onValueChange('');
		}
		if (!current.autoFocus) return;
		let inner: number | undefined;
		const outer = requestAnimationFrame(() => {
			inner = requestAnimationFrame(() => inputRef?.focus());
		});
		return () => {
			cancelAnimationFrame(outer);
			if (inner !== undefined) cancelAnimationFrame(inner);
		};
	});

	// Unmount (the popup finished closing): reset the query so the next
	// open shows the full list.
	$effect(() => () => {
		const current = latest();
		if (current.clearOnClose && current.value !== '') {
			current.onValueChange('');
		}
	});

	const handleKeyDown = (e: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) => {
		onKeyDown?.(e);
		if (e.defaultPrevented) return;
		// Escape and Tab belong to the menu (close / leave). Everything else is
		// either typing, which the menu's typeahead must not see, or list
		// navigation handled right here.
		if (e.key === 'Escape' || e.key === 'Tab') return;
		e.stopPropagation();
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			const rows = menuRows(e.currentTarget);
			if (rows.length === 0) return;
			e.preventDefault();
			(e.key === 'ArrowDown' ? rows[0] : rows[rows.length - 1]).focus();
		} else if (e.key === 'Enter') {
			// No row has focus, so there is nothing to pick. preventDefault
			// keeps a surrounding form from submitting.
			e.preventDefault();
		}
	};

	const bindInput = (node: HTMLInputElement) => {
		inputRef = node;
		ref = node;
		return () => {
			if (inputRef === node) inputRef = null;
			if (ref === node) ref = null;
		};
	};
</script>

<!-- Sticky at the top of the scrolling popup, bleeding into its 4px
     padding so the divider runs edge to edge and rows scroll underneath
     it. The field is a row's height (box-content: the padding and the
     1px rule sit outside it), with the popup's 4px inset above and
     below it inside the sticky band, and the first row 4px below the
     divider: the same 4px as the popup's sides.
     The whole band is the field: a press on its padding or the icon
     puts the caret in the input instead of doing nothing. -->
<div
	class={cn(
		'group/search sticky top-0 z-20 -mx-1 -mt-1 mb-1 box-content flex shrink-0 items-center border-b border-border/60 py-1',
		SURFACE_BG[surface],
		sizeClasses.control,
		sizeClasses.gap,
		compact ? 'px-2.5' : 'px-3',
		'cursor-text',
		className,
	)}
	role="presentation"
	onpointerdown={(e) => {
		if (e.target === inputRef) return;
		e.preventDefault();
		inputRef?.focus();
	}}
>
	<!-- Hover: the rows' fill, inset like a row (the band bleeds 4px into
	     the popup's padding, the rows sit 4px in), as a field's hover
	     fill is. Typing in it (focused), it steps back like Input's. -->
	<span
		aria-hidden="true"
		class={cn(
			'pointer-events-none absolute inset-1 -z-10 bg-transparent transition-[background-color] duration-80',
			'group-hover/search:bg-hover group-focus-within/search:bg-transparent!',
			shape.item,
		)}
	></span>
	<SearchIcon
		size={sizeClasses.icon}
		strokeWidth={1.5}
		class="shrink-0 text-muted-foreground transition-[color,stroke-width] duration-80 group-hover/search:text-foreground group-focus-within/search:text-foreground group-focus-within/search:stroke-[2]"
	/>
	<!-- rounded-none: the site's base :focus-visible rule hands focused
	     elements the shape radius, and a text input clips its caret to
	     its own corners (pill mode nicks the caret at the left edge).
	     The line box: Safari runs the caret its full height, so the
	     ladder's leading keeps it in proportion to the row. (Chrome
	     sizes the caret to the font itself, whatever the leading.) -->
	<input
		{@attach bindInput}
		type="text"
		role="searchbox"
		autocomplete="off"
		autocorrect="off"
		spellcheck={false}
		{value}
		oninput={(e) => {
			recordShownHeight();
			onValueChange(e.currentTarget.value);
		}}
		onkeydown={handleKeyDown}
		{placeholder}
		class={cn(
			'min-w-0 flex-1 rounded-none bg-transparent text-foreground placeholder:text-muted-foreground outline-none font-[inherit]',
			sizeClasses.field,
			compact ? 'leading-5' : 'leading-6',
		)}
		{...props}
	/>
</div>
