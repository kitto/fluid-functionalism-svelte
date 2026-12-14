// Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ d26eb157
// Svelte: the components are one .svelte file each; this file keeps the types, the context and
// the hooks they share.
import { getContext, setContext, untrack, type Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type {
	HTMLAnchorAttributes,
	HTMLAttributes,
	HTMLButtonAttributes,
	HTMLLiAttributes,
	HTMLOlAttributes,
} from 'svelte/elements';
import { cn } from '#lib/utils.js';
import { useShape } from '#lib/shape-context/index.js';
import { useSize, type SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// A trail of links to the current page. Every crumb in the trail (links,
// buttons and the current page) shares one fluid hover scope, so the
// highlight glides from crumb to crumb under the cursor. The separator is
// each crumb's trailing icon, so crumbs sit flush with no dead gap between
// them. A crumb can be a link, a button that opens a Dropdown (a step with
// siblings, or the collapsed middle of a long trail), and can lead with an
// icon.
//
//   <Breadcrumb>
//     <BreadcrumbList>
//       <BreadcrumbItem>
//         <BreadcrumbLink href="/">Home</BreadcrumbLink>
//       </BreadcrumbItem>
//       <BreadcrumbItem>
//         <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
//       </BreadcrumbItem>
//     </BreadcrumbList>
//   </Breadcrumb>
//
// The trail registers its targets by DOM order, so parts compose freely: no
// index props, and a Dropdown trigger wrapped around a BreadcrumbButton joins
// the scope like any link.
// ---------------------------------------------------------------------------

/** Marks the elements that join the trail's hover scope. */
export const TARGET_ATTR = 'data-breadcrumb-target';

// ─── Types ───────────────────────────────────────────────────────────────────

/** Svelte: a separator is text or a snippet, for upstream's ReactNode. */
export type BreadcrumbSeparator = string | Snippet | null;

export interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
	/** Pins the trail to one step of the size ladder (default 28px crumbs,
	 *  compact 24px). Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
	/** The trailing glyph of every crumb but the last. Defaults to the icon
	 *  set's chevron-right, which turns to point down while a step's menu is
	 *  open. `null` drops it. */
	separator?: BreadcrumbSeparator;
	/** Svelte: bindable. */
	ref?: HTMLElement | null;
}

export type BreadcrumbListProps = HTMLOlAttributes & { ref?: HTMLOListElement | null };
export type BreadcrumbItemProps = HTMLLiAttributes & { ref?: HTMLLIElement | null };

/** Props a `render` snippet receives: spread them onto its element and render `children`
 *  inside. */
export type BreadcrumbRenderProps = Record<string, unknown> & { children?: Snippet };

/** Svelte: the leading text of a crumb that also holds an element (an icon). A crumb whose
 *  children render text alone reads its label from them; text beside an element can't be
 *  split out of a snippet, so it comes in here and renders after the children. */
interface CrumbLabelProp {
	label?: string;
}

export interface BreadcrumbLinkProps extends HTMLAnchorAttributes, CrumbLabelProp {
	/** Element to render instead of `<a>`: a tag name, or a snippet that spreads the props it
	 *  receives onto its own element and renders their `children` inside. Svelte: there is no
	 *  `asChild` (a component cannot clone its children). */
	render?: string | Snippet<[BreadcrumbRenderProps]>;
	/** Svelte: bindable. */
	ref?: HTMLElement | null;
}

export interface BreadcrumbButtonProps extends HTMLButtonAttributes, CrumbLabelProp {
	/** Svelte: bindable. */
	ref?: HTMLButtonElement | null;
}

export interface BreadcrumbPageProps extends HTMLAttributes<HTMLSpanElement>, CrumbLabelProp {
	/** Svelte: bindable. */
	ref?: HTMLSpanElement | null;
}

export type BreadcrumbEllipsisProps = HTMLAttributes<HTMLSpanElement> & {
	ref?: HTMLSpanElement | null;
};

// ─── Separator context ───────────────────────────────────────────────────────

const SEPARATOR = Symbol('SeparatorContext');

/** The separator a Breadcrumb hands its crumbs; undefined means the chevron. */
export function setSeparatorContext(separator: () => BreadcrumbSeparator | undefined) {
	setContext(SEPARATOR, separator);
}

export function useSeparator(): () => BreadcrumbSeparator | undefined {
	return (
		getContext<(() => BreadcrumbSeparator | undefined) | undefined>(SEPARATOR) ?? (() => undefined)
	);
}

// ─── Crumb content ───────────────────────────────────────────────────────────

/** Svelte: upstream reads a crumb's text out of its children (`textOf`, `wrapLabels`). A
 *  snippet can't be read, so the crumb renders it into a span, attaches this, and treats it
 *  as its label when it rendered text and nothing else. `text` is null until the span mounts,
 *  or when the snippet renders an element. `textOnly` is true until the span mounts too: the
 *  server can't read the snippet, so it draws it as the label, which is what text alone
 *  hydrates to. `ellipsis` is whether the snippet rendered a
 *  BreadcrumbEllipsis and nothing else (upstream checks the child's type). Sidebar's
 *  useSnippetText does the same; a copy here keeps Breadcrumb installable on its own. */
export interface CrumbProbe {
	readonly text: string | null;
	readonly textOnly: boolean;
	/** Whether the span has mounted: before then the label is the server's guess. */
	readonly mounted: boolean;
	readonly ellipsis: boolean;
	attach: Attachment<HTMLElement>;
}

export function useCrumbProbe(): CrumbProbe {
	let text = $state<string | null>(null);
	let ellipsis = $state(false);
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
		get ellipsis() {
			return ellipsis;
		},
		attach(node) {
			mounted = true;
			const read = () => {
				const elements = Array.from(node.children);
				const content = (node.textContent ?? '').trim();
				text = elements.length === 0 && content ? content : null;
				const only = elements.length === 1 ? elements[0] : null;
				ellipsis =
					!!only &&
					only.matches('[data-slot=breadcrumb-ellipsis]') &&
					content === (only.textContent ?? '').trim();
			};
			read();
			const observer = new MutationObserver(read);
			observer.observe(node, { childList: true, characterData: true, subtree: true });
			return () => observer.disconnect();
		},
	};
}

/** Whether a crumb's label is cut short, read as the pointer or keyboard
 *  focus arrives: cheap, and current at the moment the tooltip could show. */
export function useCutLabel() {
	let cut = $state(false);
	return {
		get cut() {
			return cut;
		},
		check(crumb: HTMLElement) {
			const label = crumb.querySelector<HTMLElement>('[data-slot=breadcrumb-label]');
			cut = !!label && label.scrollWidth > label.clientWidth + 0.5;
		},
	};
}

/** A trigger's open state, from the props a Dropdown passes its trigger
 *  (Radix data-state, Base UI data-popup-open, both aria-expanded). */
export function isMenuOpen(props: Record<string, unknown>) {
	return (
		props['data-state'] === 'open' ||
		props['data-popup-open'] !== undefined ||
		props['aria-expanded'] === true ||
		props['aria-expanded'] === 'true'
	);
}

/** Merges two prop bags onto one element: `outer` wins on plain values,
 *  classes and styles combine, and duplicated handlers both run, `outer`'s
 *  first: it is the wrapper handing the crumb its props (a Tooltip or Dropdown
 *  trigger), so its handlers see the event before the crumb's own.
 *  Svelte: handlers are `on*` attributes, styles are strings. */
export function mergeCrumbProps(
	inner: Record<string, unknown>,
	outer: Record<string, unknown>,
): Record<string, unknown> {
	const merged: Record<string, unknown> = {
		...inner,
		...outer,
		class: cn(inner.class as string | undefined, outer.class as string | undefined),
		style: [inner.style, outer.style].filter(Boolean).join('; ') || undefined,
	};
	for (const key of Object.keys(inner)) {
		if (!/^on[a-z]/.test(key)) continue;
		const a = inner[key];
		const b = outer[key];
		if (typeof a === 'function' && typeof b === 'function') {
			merged[key] = (...args: unknown[]) => {
				(b as (...x: unknown[]) => void)(...args);
				(a as (...x: unknown[]) => void)(...args);
			};
		}
	}
	return merged;
}

// ─── Classes ─────────────────────────────────────────────────────────────────

/** The box every crumb shares: one segment-item high (28px, 24px compact),
 *  the ladder's row padding, an icon gap, and icons at the ladder's glyph
 *  size. A trailing separator's glyph carries its own side bearing, so the
 *  right padding steps down by it. Links and buttons add the hover and focus
 *  states on top. Svelte: a live view, read where used. */
export function useCrumbClasses() {
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const classes = $derived(
		cn(
			'relative inline-flex min-w-0 shrink-0 items-center whitespace-nowrap',
			sizeClasses.segmentItem,
			sizeClasses.itemPx,
			compact ? 'gap-1' : 'gap-1.5',
			// Not on the last item, where the separator is hidden and the crumb
			// keeps its full padding.
			compact
				? '[li:not(:last-child)_&]:has-[>[data-slot=breadcrumb-separator]]:pr-1'
				: '[li:not(:last-child)_&]:has-[>[data-slot=breadcrumb-separator]]:pr-1.5',
			compact
				? "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5"
				: "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
			shape.item,
		),
	);
	return {
		get value() {
			return classes;
		},
	};
}

/** A link or button in the trail: muted at rest, foreground while the fluid
 *  hover sits on it or its menu is open, and the library focus ring. Each
 *  stops at 12rem (10rem compact), so a long step truncates at that cap
 *  instead of crowding the trail; short steps are never cut. The current
 *  page takes whatever room is left. */
export function useTargetClasses() {
	const crumb = useCrumbClasses();
	const compact = $derived(useSize().variant === 'compact');
	const classes = $derived(
		cn(
			crumb.value,
			compact ? 'max-w-40' : 'max-w-48',
			'cursor-pointer text-muted-foreground outline-none transition-colors duration-80',
			'data-[fluid-hover-active]:text-foreground',
			// Only a menu trigger's open state: Base UI's Tooltip marks its trigger
			// data-popup-open too, and a truncated link's tooltip is not a menu.
			'[&[aria-haspopup][data-state=open]]:text-foreground [&[aria-haspopup][data-popup-open]]:text-foreground',
			'focus-visible:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			'disabled:pointer-events-none disabled:opacity-50',
		),
	);
	return {
		get value() {
			return classes;
		},
	};
}

// ─── Collapse on overflow ────────────────────────────────────────────────────

/** A crumb's width with nothing cut: the current page shrinks to fit, so its
 *  label's hidden overflow is added back. Capped links stay capped. */
function naturalWidth(item: HTMLElement) {
	let width = item.getBoundingClientRect().width;
	if (item.querySelector('[data-slot=breadcrumb-page]')) {
		item.querySelectorAll<HTMLElement>('[data-slot=breadcrumb-label]').forEach((label) => {
			width += label.scrollWidth - label.clientWidth;
		});
	}
	return width;
}

export interface UseBreadcrumbCollapseOptions {
	/** Steps in the full trail, the current page included. */
	count: number;
	/** Off, nothing hides (a trail the reader expanded). */
	enabled?: boolean;
}

/**
 * Hides middle steps while the trail is wider than its Breadcrumb. Steps go
 * from the second one on, so the first step, the last link and the current
 * page always stay; past that the page name truncates. Render the steps from
 * `hidden`: the first, an ellipsis standing for steps 1 to `hidden`, then the
 * rest. The Breadcrumb needs a bounded width: it measures itself, and as a
 * block it takes its container's. In a flex row (a header beside buttons)
 * give it `flex-1 min-w-0`, or it sizes to its content and never overflows.
 *
 *   const collapse = useBreadcrumbCollapse(() => ({ count: steps.length }));
 *   <BreadcrumbList {@attach collapse.listRef}>…</BreadcrumbList>
 *
 * Widths are read in a layout effect, before paint, and remembered per step,
 * so a hidden step comes back as soon as its width fits again. A hidden
 * step's width is the one it had when last shown: if its label changes while
 * hidden (data loading, a language switch), the decision catches up once it
 * is shown again.
 *
 * Svelte: options are a getter; `listRef` is an attachment for the list and `hidden` a live
 * field. Upstream measures after every render of the component that calls it; here the
 * list's own changes (steps added or removed, a label changing) and the container's resizes
 * trigger the same pass.
 */
export function useBreadcrumbCollapse(options: () => UseBreadcrumbCollapseOptions): {
	listRef: Attachment<HTMLOListElement>;
	readonly hidden: number;
} {
	const { count, enabled = true } = $derived(options());
	let list = $state<HTMLOListElement | null>(null);
	const widths: number[] = [];
	let ellipsisWidth = 0;
	let hidden = $state(0);
	let changed = $state(0);

	// Every change to the trail, on purpose: any step's label can change its width. The
	// `next !== hidden` guard settles it in one extra pass at most.
	$effect(() => {
		const node = list;
		const nav = node?.parentElement;
		void changed;
		const total = count;
		const on = enabled;
		const shownHidden = hidden;
		if (!node || !nav) return;
		untrack(() => {
			const items = Array.from(node.children).filter((child): child is HTMLElement =>
				child.matches('[data-slot=breadcrumb-item]'),
			);
			const isEllipsis = (item: HTMLElement) =>
				!!item.querySelector('[data-slot=breadcrumb-ellipsis]');
			const steps = items.filter((item) => !isEllipsis(item));
			const ellipsis = items.find(isEllipsis);
			if (ellipsis) ellipsisWidth = naturalWidth(ellipsis);
			// The rendered steps are 0, then hidden + 1 onward.
			steps.forEach((item, i) => {
				const index = shownHidden > 0 && i > 0 ? i + shownHidden : i;
				if (index < total) widths[index] = naturalWidth(item);
			});

			let next = 0;
			if (on) {
				const available = nav.clientWidth;
				const width = (i: number) => widths[i] ?? 0;
				let sum = 0;
				for (let i = 0; i < total; i++) sum += width(i);
				const maxHidden = Math.max(0, total - 3);
				// An ellipsis not drawn yet is about one square crumb with its chevron.
				const ellipsisCost = ellipsisWidth || 44;
				if (sum > available + 0.5) {
					let shown = sum + ellipsisCost;
					while (next < maxHidden && shown > available + 0.5) {
						shown -= width(1 + next);
						next++;
					}
				}
			}
			if (next !== hidden) hidden = next;
		});
	});

	// Container resizes and the list's own changes re-run the pass above.
	const listRef: Attachment<HTMLOListElement> = (node) => {
		list = node;
		const bump = () => untrack(() => (changed += 1));
		const nav = node.parentElement;
		const ro = nav && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(bump) : null;
		if (nav) ro?.observe(nav);
		const mo = new MutationObserver(bump);
		mo.observe(node, { childList: true, characterData: true, subtree: true });
		return () => {
			ro?.disconnect();
			mo.disconnect();
			if (list === node) list = null;
		};
	};

	return {
		listRef,
		get hidden() {
			return enabled ? hidden : 0;
		},
	};
}
