// Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ d26eb157
// Svelte: each component is its own .svelte file; this file keeps the data types, the shortcut
// and filter helpers, the contexts the parts share and the dialogs' peer list.
import { getContext, setContext } from 'svelte';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { FluidHoverSource } from '#lib/components/ui/fluid-hover-highlight/index.js';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';

// ---------------------------------------------------------------------------
// Command menu
//
// A search field over a list of actions: type to filter, arrows to move the
// highlight, Enter to run. The input keeps DOM focus the whole time and
// points at the highlighted row through aria-activedescendant, so the list
// needs no primitive of its own; the one thing a primitive would add, the
// modal shell, comes from the Dialog this file imports (CommandMenuDialog).
//
// Items are data: pass `items` to the root and the list renders a row per
// match, grouped under their `group` headings. Rows are yours to customize
// through `renderItem`, or through the props on CommandMenuItem. The panel
// is sized by its rows: give the root (or its dialog) a max-height and the
// list scrolls past it.
//
// The highlight is the fluid hover fill and nothing else: the pointer moves
// it through useFluidHover, the keyboard moves it through setActiveIndex,
// and Enter runs whatever it sits on. There is no focus ring in the list,
// like the dropdown and combobox popups.
// ---------------------------------------------------------------------------

export interface CommandMenuItemData {
	/** Unique id. Doubles as the row's key and `aria-activedescendant` target. */
	value: string;
	label: string;
	/** What the footer names Enter while the row is highlighted, e.g. "Open
	 *  Showcase" for a row labelled "Showcase". Defaults to the label. */
	action?: string;
	/** Secondary text after the label: the label's size, in the muted
	 *  color. */
	description?: string;
	icon?: IconComponent;
	/** Keys shown at the row's trailing edge, e.g. `"mod+p"` or `"⌘⇧P"`.
	 *  Display only: bind the combo yourself. */
	shortcut?: string;
	/** Extra terms the filter matches besides label and description. */
	keywords?: readonly string[];
	/** Heading the row is listed under. Groups keep the order their first
	 *  item appears in; ungrouped items form an unlabelled section. */
	group?: string;
	disabled?: boolean;
	/** An action that destroys something (Delete): the row reads in the
	 *  destructive color. */
	destructive?: boolean;
	/** Runs when the row is picked, before the root's `onSelect`. */
	onSelect?: () => void;
}

/** Contiguous slice of the visible rows under one heading. */
export interface CommandMenuSection {
	id: string;
	heading: string | null;
	items: CommandMenuItemData[];
	/** Flat index of the section's first row. */
	start: number;
}

// ---------------------------------------------------------------------------
// Shortcuts — one string syntax for both the trigger combo and the caps a row
// displays. Tokens join with "+": modifiers first, then one key.
//   "mod+k"        ⌘K on a Mac, Ctrl+K elsewhere
//   "mod+shift+p"  ⌘⇧P / Ctrl+Shift+P
//   "/"            a bare key
// Pre-formatted caps ("⌘K", "⌘⇧P") display as-is, one cap per glyph.
// ---------------------------------------------------------------------------

export interface ParsedShortcut {
	/** ⌘ on a Mac, Ctrl elsewhere. Matches either while listening, so a Ctrl
	 *  press on a Mac still opens the menu. */
	mod: boolean;
	meta: boolean;
	ctrl: boolean;
	alt: boolean;
	shift: boolean;
	/** Lowercase `KeyboardEvent.key` ("k", "/", "escape"). */
	key: string;
}

const MODIFIER_TOKENS: Record<string, keyof Omit<ParsedShortcut, 'key'>> = {
	mod: 'mod',
	cmd: 'meta',
	command: 'meta',
	meta: 'meta',
	win: 'meta',
	super: 'meta',
	ctrl: 'ctrl',
	control: 'ctrl',
	alt: 'alt',
	option: 'alt',
	opt: 'alt',
	shift: 'shift',
};

/** Named keys, as `KeyboardEvent.key` spells them (lowercased). */
const KEY_ALIASES: Record<string, string> = {
	esc: 'escape',
	return: 'enter',
	space: ' ',
	spacebar: ' ',
	up: 'arrowup',
	down: 'arrowdown',
	left: 'arrowleft',
	right: 'arrowright',
	del: 'delete',
	plus: '+',
};

/** Splits a combo on "+", keeping a trailing "+" as the key itself. */
function shortcutTokens(shortcut: string): string[] {
	const trimmed = shortcut.trim();
	if (trimmed === '') return [];
	const tokens = trimmed.split('+').map((t) => t.trim());
	// "mod++" splits into ["mod", "", ""]: the empties were a literal "+".
	const out: string[] = [];
	for (let i = 0; i < tokens.length; i++) {
		if (tokens[i] === '' && i > 0) {
			if (out[out.length - 1] !== '+') out.push('+');
			continue;
		}
		if (tokens[i] !== '') out.push(tokens[i]);
	}
	return out;
}

export function parseShortcut(shortcut: string): ParsedShortcut {
	const parsed: ParsedShortcut = {
		mod: false,
		meta: false,
		ctrl: false,
		alt: false,
		shift: false,
		key: '',
	};
	for (const token of shortcutTokens(shortcut)) {
		const lower = token.toLowerCase();
		const modifier = MODIFIER_TOKENS[lower];
		if (modifier) parsed[modifier] = true;
		else parsed.key = KEY_ALIASES[lower] ?? lower;
	}
	return parsed;
}

/** Whether a keydown is the parsed combo. The physical key (`code`) stands
 *  in when `key` is not a Latin letter or digit — non-Latin layouts
 *  (Cyrillic, Greek) — or whenever ⌥ is held, since a Mac ⌥ combo usually
 *  turns `key` into a symbol but not on every layout. Without ⌥ a Latin
 *  letter is taken at face value, so on Dvorak or AZERTY the key that types
 *  "t" is never read as the physical K. */
export function matchesShortcut(
	e: Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>,
	parsed: ParsedShortcut,
): boolean {
	if (parsed.key === '') return false;
	const key = e.key.toLowerCase();
	const byCode =
		parsed.key.length === 1 &&
		/[a-z0-9]/.test(parsed.key) &&
		(e.altKey || !/^[a-z0-9]$/i.test(e.key)) &&
		e.code.toLowerCase() === (/[a-z]/.test(parsed.key) ? `key${parsed.key}` : `digit${parsed.key}`);
	if (key !== parsed.key && !byCode) return false;
	if (parsed.mod) {
		if (!e.metaKey && !e.ctrlKey) return false;
	} else if (e.metaKey !== parsed.meta || e.ctrlKey !== parsed.ctrl) {
		return false;
	}
	if (e.altKey !== parsed.alt) return false;
	// Shift is implied by an uppercase letter or a shifted symbol, so it is
	// only checked when the combo names it.
	if (parsed.shift && !e.shiftKey) return false;
	return true;
}

/** Whether the parsed combo holds any modifier, i.e. is safe to fire while
 *  typing in a field. A bare key stays out of inputs. */
export function hasModifier(parsed: ParsedShortcut): boolean {
	return parsed.mod || parsed.meta || parsed.ctrl || parsed.alt;
}

const CAP_LABELS: Record<string, { mac: string; other: string }> = {
	mod: { mac: '⌘', other: 'Ctrl' },
	meta: { mac: '⌘', other: 'Win' },
	ctrl: { mac: '⌃', other: 'Ctrl' },
	alt: { mac: '⌥', other: 'Alt' },
	shift: { mac: '⇧', other: 'Shift' },
	enter: { mac: '↵', other: 'Enter' },
	escape: { mac: 'Esc', other: 'Esc' },
	backspace: { mac: '⌫', other: 'Backspace' },
	delete: { mac: '⌦', other: 'Del' },
	tab: { mac: '⇥', other: 'Tab' },
	' ': { mac: 'Space', other: 'Space' },
	arrowup: { mac: '↑', other: '↑' },
	arrowdown: { mac: '↓', other: '↓' },
	arrowleft: { mac: '←', other: '←' },
	arrowright: { mac: '→', other: '→' },
};

const PREFORMATTED = /^[⌘⌃⌥⇧↵⌫⌦⇥↑↓←→]+[A-Za-z0-9]?$/;

/** The caps a shortcut displays, in order: modifiers as symbols on a Mac and
 *  words elsewhere, letters upper-cased, named keys spelled out. */
export function formatShortcut(shortcut: string, mac: boolean): string[] {
	const caps: string[] = [];
	for (const token of shortcutTokens(shortcut)) {
		if (PREFORMATTED.test(token)) {
			caps.push(...Array.from(token));
			continue;
		}
		const lower = token.toLowerCase();
		const modifier = MODIFIER_TOKENS[lower];
		const name = modifier ?? KEY_ALIASES[lower] ?? lower;
		const cap = CAP_LABELS[name];
		if (cap) caps.push(mac ? cap.mac : cap.other);
		else if (name.length === 1) caps.push(name.toUpperCase());
		else caps.push(name.charAt(0).toUpperCase() + name.slice(1));
	}
	return caps;
}

/** Whether the page runs on a Mac — the platform that draws ⌘ and ⌥. */
export function isMacPlatform(): boolean {
	if (typeof navigator === 'undefined') return false;
	const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
	const platform = nav.userAgentData?.platform ?? nav.platform ?? '';
	return /mac|iphone|ipad|ipod/i.test(platform);
}

// The platform never changes, so it is read once and served as a store
// snapshot. The server can't see navigator: it (and hydration) draws what
// CommandMenuPlatform says, ⌘ when nothing does, and a wrong guess swaps in
// the render that follows, with no state or effect per cap.
let macPlatform: boolean | null = null;
const readMac = () => (macPlatform ??= isMacPlatform());

// Svelte: the context key, set by CommandMenuPlatform (React: PlatformContext.Provider).
const PlatformContext = Symbol('CommandMenuPlatform');

export const setPlatformContext = (value: { readonly mac: boolean }) =>
	setContext(PlatformContext, value);

// Svelte: there is no store snapshot that tells hydration from a client render, so every
// reader draws the server's guess until the first effect after it mounts, then the platform.
// Effects run before the browser paints, so a client-only render never shows the guess.
let hydrated = $state(false);

/** Whether to draw ⌘ and ⌥ rather than Ctrl and Alt.
 *  Svelte: returns a getter; read it with `$derived.by(useIsMac())`. */
export function useIsMac(): () => boolean {
	const ctx = getContext<{ readonly mac: boolean } | undefined>(PlatformContext);
	$effect(() => {
		hydrated = true;
	});
	return () => (hydrated ? readMac() : (ctx?.mac ?? true));
}

export function isEditable(target: EventTarget | null): boolean {
	const el = target as HTMLElement | null;
	if (!el) return false;
	return (
		el.tagName === 'INPUT' ||
		el.tagName === 'TEXTAREA' ||
		el.tagName === 'SELECT' ||
		el.isContentEditable
	);
}

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------

/** Every word of the query appears somewhere in the label, description, or
 *  keywords, case-insensitively. Order is kept: rows never re-sort under
 *  the cursor as the query grows. */
export function defaultCommandMenuFilter(item: CommandMenuItemData, query: string): boolean {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (words.length === 0) return true;
	const haystack = [item.label, item.description ?? '', ...(item.keywords ?? [])]
		.join(' ')
		.toLowerCase();
	return words.every((word) => haystack.includes(word));
}

/** Groups the visible rows into sections, suggestions first while the query
 *  is empty. Exported for the unit test. */
export function sectionRows(
	visible: readonly CommandMenuItemData[],
	suggestions: readonly string[] | undefined,
	suggestionsLabel: string,
	query: string,
): CommandMenuSection[] {
	const sections: CommandMenuSection[] = [];
	const byHeading = new Map<string | null, CommandMenuSection>();
	const suggested = new Set(query === '' ? (suggestions ?? []) : []);
	let index = 0;
	const push = (heading: string | null, id: string, item: CommandMenuItemData) => {
		let section = byHeading.get(heading);
		if (!section) {
			section = { id, heading, items: [], start: 0 };
			byHeading.set(heading, section);
			sections.push(section);
		}
		section.items.push(item);
	};
	// Suggested rows lead, in the order `suggestions` lists them, and leave
	// their own group so nothing is listed twice.
	if (suggested.size > 0) {
		const pool = new Map(visible.map((item) => [item.value, item]));
		for (const value of suggestions ?? []) {
			const item = pool.get(value);
			if (item) push(suggestionsLabel, 'suggestions', item);
		}
	}
	for (const item of visible) {
		if (suggested.has(item.value)) continue;
		push(item.group ?? null, item.group ? `group:${item.group}` : 'ungrouped', item);
	}
	for (const section of sections) {
		section.start = index;
		index += section.items.length;
	}
	return sections;
}

// ---------------------------------------------------------------------------
// Contexts
// ---------------------------------------------------------------------------

// Svelte: no highlight store. Rows read `activeIndex` through the context's getter, and a
// row's `$derived` over it updates only the rows whose answer changed (React subscribes each
// row to a store for the same reason).
export interface CommandMenuContextValue {
	readonly query: string;
	setQuery: (query: string) => void;
	readonly sections: CommandMenuSection[];
	/** The visible rows, flat, in list order: the keyboard's index space. */
	readonly rows: CommandMenuItemData[];
	readonly itemsByValue: Map<string, CommandMenuItemData>;
	readonly listId: string;
	/** Svelte: the list and the field hand their elements up (React: refs). */
	readonly list: HTMLDivElement | null;
	setList: (node: HTMLDivElement | null) => void;
	readonly input: HTMLInputElement | null;
	setInput: (node: HTMLInputElement | null) => void;
	registerItem: UseFluidHoverReturn['registerItem'];
	setActiveIndex: UseFluidHoverReturn['setActiveIndex'];
	readonly listHandlers: UseFluidHoverReturn['handlers'];
	/** The highlighted index (React: the highlight store). */
	readonly activeIndex: number | null;
	/** What the list's fill reads: the index and the measured rects. */
	readonly fill: FluidHoverSource;
	select: (item: CommandMenuItemData) => void;
	/** Moves the highlight from the keyboard: a step (wrapping), or an end. */
	move: (to: 1 | -1 | 'first' | 'last') => void;
	/** The mounted CommandMenuTabs, so ← and → in the field switch tabs. */
	tabsRef: { current: CommandMenuTabsHandle | null };
	readonly tabsMounted: boolean;
	setTabsMounted: (mounted: boolean) => void;
}

export interface CommandMenuTab {
	value: string;
	label: string;
	icon?: IconComponent;
}

export interface CommandMenuTabsHandle {
	tabs: readonly CommandMenuTab[];
	value: string;
	onValueChange: (value: string) => void;
}

const CommandMenuContext = Symbol('CommandMenuContext');

export const setCommandMenuContext = (value: CommandMenuContextValue) =>
	setContext(CommandMenuContext, value);

export function useCommandMenu(): CommandMenuContextValue {
	const ctx = getContext<CommandMenuContextValue | undefined>(CommandMenuContext);
	if (!ctx) throw new Error('CommandMenu compound components must be inside <CommandMenu>');
	return ctx;
}

// Each rendered row learns its flat index from the list, so custom rows
// never number themselves.
// Svelte: a getter, since a row keeps its component while its index changes.
const CommandMenuIndexContext = Symbol('CommandMenuIndexContext');

export const setCommandMenuIndexContext = (index: () => number) =>
	setContext(CommandMenuIndexContext, index);
export const useCommandMenuIndex = () =>
	getContext<(() => number) | undefined>(CommandMenuIndexContext) ?? (() => 0);

export interface CommandMenuDialogContextValue {
	close: () => void;
}

const CommandMenuDialogContext = Symbol('CommandMenuDialogContext');

export const setCommandMenuDialogContext = (value: CommandMenuDialogContextValue) =>
	setContext(CommandMenuDialogContext, value);
export const useCommandMenuDialog = () =>
	getContext<CommandMenuDialogContextValue | undefined>(CommandMenuDialogContext) ?? null;

// Tells a CommandMenuFilters it is inside the tab row, where the row owns
// the padding and the bar only hugs its controls.
const TabsRowContext = Symbol('CommandMenuTabsRow');

export const setTabsRowContext = () => setContext(TabsRowContext, true);
export const useTabsRow = () => getContext<boolean | undefined>(TabsRowContext) ?? false;

export interface CommandMenuHint {
	label: string;
	/** A combo, or a list of separate caps. */
	keys: string | readonly string[];
}

// ---------------------------------------------------------------------------
// CommandMenuDialog's peers
// ---------------------------------------------------------------------------

// Every mounted dialog listens for its own combo; one of them answers a
// press. An open dialog answers first (the press closes it). Otherwise the
// most recently mounted one with that combo whose scope holds the focus
// does: a dialog without a scope is in scope everywhere, so an app-wide
// palette keeps its key, and a scoped one (a docs demo, a pane) takes it
// only while focus is inside its element. Peers are matched on the parsed
// combo, so "mod+k", "cmd+k" and "Mod+K" are one key.
export const mountedDialogs: {
	combo: string;
	isOpen: () => boolean;
	inScope: () => boolean;
}[] = [];

export function comboKey(parsed: ParsedShortcut): string {
	return [
		parsed.mod && 'mod',
		parsed.meta && 'meta',
		parsed.ctrl && 'ctrl',
		parsed.alt && 'alt',
		parsed.shift && 'shift',
		parsed.key,
	]
		.filter(Boolean)
		.join('+');
}
