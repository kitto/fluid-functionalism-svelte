// Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7
// Svelte: the components are one .svelte file each; this file keeps the constants, the types,
// the contexts and the hooks they share.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLInputAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { ButtonProps } from '#lib/components/ui/button/index.js';

// ─── Constants ───────────────────────────────────────────────────────────────

export const SIDEBAR_COOKIE_NAME = 'sidebar_state';
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
export const SIDEBAR_WIDTH = '16rem';
export const SIDEBAR_WIDTH_MOBILE = '18rem';
/** Bare-key toggle defaults: "[" for a left sidebar, "]" for a right one.
 *  Bare (no ⌘/Ctrl) so the browser's history shortcuts stay untouched. */
export const SIDEBAR_KEYBOARD_SHORTCUT = '[';
export const SIDEBAR_KEYBOARD_SHORTCUT_RIGHT = ']';
/** Drag-resize clamp for the built-in rail handle (px). */
export const SIDEBAR_MIN_WIDTH = 160;
export const SIDEBAR_MAX_WIDTH = 360;
/** Dragging this far past the minimum width collapses the sidebar instead of
 *  bottoming out — the same "throw it at the edge to dismiss" affordance
 *  native apps use. */
export const SIDEBAR_COLLAPSE_SLOP = 56;

// ─── Context ─────────────────────────────────────────────────────────────────

export type SidebarSide = 'left' | 'right';
export type SidebarVariant = 'sidebar' | 'floating' | 'inset';
export type SidebarCollapsible = 'offcanvas' | 'none';

/** Svelte: a setter takes a value or an updater, as React's state setters do. */
type SetState<T> = (value: T | ((prev: T) => T)) => void;

export interface SidebarContextValue {
	state: 'expanded' | 'collapsed';
	open: boolean;
	setOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
	openMobile: boolean;
	setOpenMobile: SetState<boolean>;
	isMobile: boolean;
	toggleSidebar: () => void;
	/** Live rail width — the rail's drag-resize updates it. */
	width: string;
	setWidth: (width: string) => void;
	widthMobile: string;
	mobileBreakpoint: number;
	/** Which edge the rendered Sidebar sits on (registered by <Sidebar/>). */
	side: SidebarSide;
	/** Internal: <Sidebar/> reports its side so the provider can resolve the
	 *  default shortcut and the rail can mirror. */
	registerSide: (side: SidebarSide) => void;
	/** The resolved toggle key ("[" / "]" / custom / null when disabled). */
	shortcut: string | null;
	/** Collapsed-peek mode: reveal the sidebar as a floating overlay from the
	 *  collapsed edge on hover or click, without pinning it open. */
	peek: 'hover' | 'click' | 'none';
	/** True while the collapsed sidebar is peeking as an overlay. */
	isPeeking: boolean;
	setIsPeeking: SetState<boolean>;
	/** Shared hover-intent machinery for the peek: ONE timer serves every
	 *  affordance that can float the rail out (the edge strip, the trigger),
	 *  so crossing between them — or into the peeked card — cancels a pending
	 *  dismissal instead of racing a second timer. */
	schedulePeek: () => void;
	scheduleDismissPeek: () => void;
	cancelPeekTimer: () => void;
	/** Internal: true while the rail is being drag-resized (disables the
	 *  width spring so the panel tracks the pointer 1:1). */
	isResizing: boolean;
	setIsResizing: SetState<boolean>;
}

// Mounted-provider registry for the global toggle shortcut. The listener has
// to be global (the key should work without focus in the sidebar), but only
// ONE provider may answer a keypress: the innermost one containing focus, or —
// when focus is outside every provider — the OUTERMOST mounted one (the
// app-shell provider that wraps everything else; mount order can't be used
// because a persistent layout provider mounts once while demos mount later
// on navigation). Same pattern as AskUserQuestions' 1-9 shortcuts.
export const mountedProviders: HTMLElement[] = [];

const SIDEBAR = Symbol('SidebarContext');

/** Svelte: the provider hands down a live view (see `#lib/live.js`): read its fields where they
 *  are used, so they stay current. */
export function setSidebarContext(value: SidebarContextValue) {
	setContext(SIDEBAR, value);
}

export function useSidebar(): SidebarContextValue {
	const ctx = getContext<SidebarContextValue | undefined>(SIDEBAR);
	if (!ctx) throw new Error('useSidebar must be used within a SidebarProvider');
	return ctx;
}

/** Calls `onToggle` as a popup trigger opens and closes, read from the
 *  attributes the primitives set on the trigger itself (Radix data-state,
 *  Base UI data-popup-open, aria-expanded). Returns a ref callback for the
 *  trigger. Watched on that one element on purpose: a `:has()` rule keyed
 *  on those attributes made every menu anywhere on the page recalc the
 *  whole document's style as it opened (about 25ms on a long page).
 *  Svelte: `onToggle` is a getter; the returned function is an attachment, and the watch ends
 *  when the element goes. */
export function useTriggerOpen(onToggle: () => ((open: boolean) => void) | undefined) {
	return (el: HTMLElement) => {
		if (typeof MutationObserver === 'undefined') return;
		let open = false;
		const read = () => {
			const next =
				el.getAttribute('data-state') === 'open' ||
				el.hasAttribute('data-popup-open') ||
				el.getAttribute('aria-expanded') === 'true';
			if (next === open) return;
			open = next;
			onToggle()?.(next);
		};
		const observer = new MutationObserver(read);
		observer.observe(el, {
			attributes: true,
			attributeFilter: ['data-state', 'data-popup-open', 'aria-expanded'],
		});
		read();
		return () => {
			observer.disconnect();
			if (open) onToggle()?.(false);
		};
	};
}

// ─── SidebarGroup context ────────────────────────────────────────────────────

export interface SidebarGroupContextValue {
	open: boolean;
	toggle: () => void;
	contentId: string;
	/** How many header action buttons overlay the label's right edge — the
	 *  collapsible label pads itself so its chevron clears them.
	 *  Svelte: each SidebarGroupAction in the group adds itself (see registerAction). */
	actionsCount: number;
	/** True while a header action's popup is open: the chevron stays shown. */
	actionOpen: boolean;
	onActionToggle: (open: boolean) => void;
	/** Svelte: a header action counts itself in `actionsCount` while it is mounted. */
	registerAction: () => () => void;
	/** Svelte: true while the pointer or focus is on a header action. Upstream wraps the label
	 *  and the actions in one hover scope; here the actions are the label's siblings, so they
	 *  report hover to the group, and the chevron shows as it does for an open action popup. */
	actionHover: boolean;
	setActionHover: (hovered: boolean) => void;
}

const GROUP = Symbol('SidebarGroupContext');

/** Svelte: a getter, null while the group isn't collapsible (upstream provides null then). */
export function setSidebarGroupContext(get: () => SidebarGroupContextValue | null) {
	setContext(GROUP, get);
}

export function useSidebarGroup(): () => SidebarGroupContextValue | null {
	const get = getContext<(() => SidebarGroupContextValue | null) | undefined>(GROUP);
	return () => get?.() ?? null;
}

/** True while rendering inside a SidebarGroupActions cluster, where each
 *  action sits in the flex row instead of positioning itself absolutely. */
const GROUP_ACTIONS = Symbol('GroupActionsContext');

export function setGroupActionsContext(value: boolean) {
	setContext(GROUP_ACTIONS, value);
}

export function useGroupActionsContext(): boolean {
	return getContext<boolean | undefined>(GROUP_ACTIONS) ?? false;
}

// ─── Slot (render polymorphism) ──────────────────────────────────────────────

/** What a `render` snippet receives: spread it onto the element, and render
 *  `children` inside it. */
export type SlotRenderProps = Record<string, unknown> & { children?: Snippet };

/** Svelte: `asChild` is not offered (a component cannot clone its children). `render` is a tag
 *  name, or a snippet that spreads the props it receives onto its element and renders their
 *  `children` inside, as for Button. */
export type SlotRender = string | Snippet<[SlotRenderProps]>;

// ─── Props ───────────────────────────────────────────────────────────────────

export interface SidebarProviderProps extends HTMLAttributes<HTMLDivElement> {
	defaultOpen?: boolean;
	/** Svelte: bindable. */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** Persist the desktop open state to the `sidebar_state` cookie so a server
	 *  layout can read it back into `defaultOpen`. Mobile state never persists. */
	persist?: boolean;
	/** Bare-key toggle shortcut. Defaults to "[" for a left sidebar and "]"
	 *  for a right one; `null` disables it. */
	shortcut?: string | null;
	/** Viewport width (px) below which the sidebar renders as a drawer. */
	mobileBreakpoint?: number;
	/** While collapsed, reveal the sidebar as a floating overlay from the
	 *  edge — on hover (with intent delay) or on click of the edge strip.
	 *  Peeking never pins the sidebar or writes the cookie. @default "none" */
	peek?: 'hover' | 'click' | 'none';
	width?: string;
	widthMobile?: string;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export interface SidebarShellProps extends HTMLAttributes<HTMLDivElement> {
	side: SidebarSide;
	variant: SidebarVariant;
	/** The `sidebar` variant's inner-edge border. Default true. */
	bordered?: boolean;
	/** Render the built-in resize/collapse rail handle. `false` hides it and
	 *  disables drag-resize — the trigger and keyboard shortcut still toggle. */
	rail?: boolean;
	/** Pin the rail's tooltip open (`true`) or closed (`false`); `undefined`
	 *  leaves it on hover. Dragging always hides it. */
	railTooltipOpen?: boolean;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export type SidebarTriggerProps = ButtonProps;

export interface SidebarRailProps extends HTMLButtonAttributes {
	/** Pin the tooltip open/closed; `undefined` leaves it on hover. */
	tooltipOpen?: boolean;
	ref?: HTMLButtonElement | null;
}

export interface SidebarInsetProps extends HTMLAttributes<HTMLElement> {
	ref?: HTMLElement | null;
	children?: Snippet;
}

export interface SidebarInputProps extends HTMLInputAttributes {
	ref?: HTMLInputElement | null;
}

export interface SidebarSectionProps extends HTMLAttributes<HTMLDivElement> {
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export interface SidebarGroupProps extends SidebarSectionProps {
	/** Makes the group's SidebarGroupLabel a toggle that collapses everything
	 *  rendered after it — a group-level accordion. Uncontrolled by default;
	 *  pass `open`/`onOpenChange` to control it.
	 *  Svelte: what folds is the group's SidebarGroupContent (see DIVERGENCES.md). */
	collapsible?: boolean;
	/** Svelte: bindable. */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
}

export interface SidebarGroupLabelProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	render?: SlotRender;
	/** Svelte: the label's leading text, which truncates; `children` render after it as flex
	 *  siblings (count badges, trailing controls). A string `children` is the label too. */
	label?: string;
	ref?: HTMLElement | null;
	children?: Snippet | string;
}

export interface SidebarGroupActionProps extends HTMLButtonAttributes {
	render?: SlotRender;
	ref?: HTMLElement | null;
	children?: Snippet;
}

/** Header action cluster: 1–3 SidebarGroupActions laid out in a row over the
 *  group label's right edge. Use instead of a lone SidebarGroupAction when a
 *  section needs several controls. */
export type SidebarGroupActionsProps = SidebarSectionProps;

/** Svelte: runs a handler the element already gets (a tooltip trigger's, say) before the part's
 *  own, as React's prop merging does when a primitive clones its child. */
export function chain<E extends Event>(
	theirs: unknown,
	ours: ((event: E) => void) | undefined,
): ((event: E) => void) | undefined {
	if (typeof theirs !== 'function') return ours;
	if (!ours) return theirs as (event: E) => void;
	return (event) => {
		(theirs as (event: E) => void)(event);
		ours(event);
	};
}

/** Svelte: upstream reads a label's leading text out of its children. A snippet can't be read,
 *  so a part renders it where the label goes, attaches this, and keeps it there while the
 *  snippet renders text and nothing else. `text` is null until the span mounts, or when the
 *  snippet renders an element. `textOnly` is true until the span mounts too: the server can't
 *  read the snippet, so it draws it as the label, which is what a text-only snippet hydrates to;
 *  a snippet that renders an element moves out of the label once the page is up. */
export function useSnippetText(): {
	readonly text: string | null;
	readonly textOnly: boolean;
	/** Whether the span has mounted: before then the label is the server's guess. */
	readonly mounted: boolean;
	attach: (node: HTMLElement) => () => void;
} {
	let text = $state<string | null>(null);
	let mounted = $state(false);
	return {
		get text() {
			return text;
		},
		get textOnly() {
			return !mounted || text !== null;
		},
		get mounted() {
			return mounted;
		},
		attach(node) {
			mounted = true;
			const read = () => {
				let only = true;
				for (const child of node.childNodes) {
					if (child.nodeType === Node.ELEMENT_NODE) {
						only = false;
						break;
					}
				}
				const content = only ? (node.textContent ?? '').trim() : '';
				text = content || null;
			};
			read();
			const observer = new MutationObserver(read);
			observer.observe(node, { childList: true, characterData: true, subtree: true });
			return () => observer.disconnect();
		},
	};
}
