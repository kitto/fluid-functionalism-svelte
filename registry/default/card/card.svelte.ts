// Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157
// Svelte: the parts are `card*.svelte`; this file keeps the types, the two contexts and the
// button variants they share.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { IconComponent } from '#lib/icon-context/index.js';

// ---------------------------------------------------------------------------
// Card is shadcn/ui's compositional card — the same parts and `data-slot`
// contract (Card, CardHeader, CardTitle, CardDescription, CardAction,
// CardContent, CardFooter) — with the Fluid Functionalism layer on top:
// design tokens, a weight-animated title, and a sibling CardGroup that owns
// layout (stacked list, inline rows, or grid) plus the magnetic fluid hover
// highlight that previews where a click will land.
//
// Unlike stock shadcn, the surface is transparent and borderless by default:
// cards inherit whatever substrate their parent provides (see the Surfaces
// system) and lean on hairline dividers / the fluid hover highlight rather than
// a drawn frame. A Card renders fine on its own; inside a CardGroup it
// registers itself so the group's highlight can find it.
// ---------------------------------------------------------------------------

export type CardOrientation = 'card' | 'inline';
export type CardBorder = 'none' | 'outlined';

// ── Group context ────────────────────────────────────────

/** Svelte: a card's place in its group. The group hands one out as each card starts and
 *  numbers them in document order, for upstream's `Children.map` + `cloneElement`. */
export interface CardSlot {
	selected: () => boolean;
	element: HTMLElement | null;
}

export interface CardGroupContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	readonly activeIndex: number | null;
	/** Index of the persistently-selected card, or -1. Its neighbours drop the
	 *  hairline that would otherwise cut across the selection fill. */
	readonly selectedIndex: number;
	readonly orientation: CardOrientation;
	readonly columns: number;
	readonly count: number;
	/** Individual cards carry their own border/tile shape (separated grids). */
	readonly separated: boolean;
	/** Inner hairline dividers are drawn between adjacent cards. */
	readonly divided: boolean;
	readonly outlined: boolean;
	/** The group's highlight glides over its clickable cards. */
	readonly fluidHover: boolean;
	/** Svelte: the group's element, so a card can tell it is a direct child. */
	readonly element: HTMLElement | null;
	/** Svelte: joins the group; the slot's place is `indexOf(slot)`. */
	claim: (selected: () => boolean) => CardSlot;
	release: (slot: CardSlot) => void;
	indexOf: (slot: CardSlot) => number;
	/** Svelte: numbers the cards in document order again, once one has its element. */
	sort: () => void;
}

const CARD_GROUP = Symbol('CardGroupContext');

export function setCardGroupContext(value: CardGroupContextValue) {
	setContext(CARD_GROUP, value);
}

export function useCardGroupContext(): CardGroupContextValue | null {
	return getContext<CardGroupContextValue | undefined>(CARD_GROUP) ?? null;
}

// ── Per-card context ─────────────────────────────────────
// Lets the compositional parts (title, header, footer…) adapt to the card
// they're inside without threading props: the title reads `emphasized` to
// animate its weight; parts read `orientation` to switch padding/flow.

export interface CardImageEntry {
	src: string;
	alt?: string;
	class?: string;
}

export interface CardContextValue {
	readonly emphasized: boolean;
	readonly orientation: CardOrientation;
	readonly clickable: boolean;
	/** An inline card holding a full CardImage centres its text + actions in a
	 *  column beside the image, so the footer drops below the text (hugged and
	 *  vertically centred) instead of trailing to the right. */
	readonly hasImage: boolean;
	/** The card takes a hover fill: the group's gliding highlight, or its own
	 *  tint when it stands alone. */
	readonly hovers: boolean;
	/** Svelte: a CardImage announces itself here, for upstream's scan of the card's children. */
	addImage?: (entry: () => CardImageEntry) => () => void;
}

const CARD = Symbol('CardContext');

const defaultCardContext: CardContextValue = {
	emphasized: false,
	orientation: 'card',
	clickable: false,
	hasImage: false,
	hovers: false,
};

export function setCardContext(value: CardContextValue) {
	setContext(CARD, value);
}

export function useCardContext(): CardContextValue {
	return getContext<CardContextValue | undefined>(CARD) ?? defaultCardContext;
}

/** Svelte: whether this component renders inside a Card's content (and not inside a CardGroup
 *  nested in it). Upstream's group indexes only its direct children through cloneElement, so a
 *  card nested in a grouped card takes no slot. */
export function isInsideCard(): boolean {
	return getContext<CardContextValue | undefined>(CARD) !== undefined;
}

/** A CardGroup starts a new level: its cards are direct children again. */
export function resetCardContext() {
	setContext(CARD, undefined);
}

// ── Props ────────────────────────────────────────────────

export interface CardGroupProps extends HTMLAttributes<HTMLDivElement> {
	/** How each card lays its own content out.
	 *  "card" — stacked vertically (media/header on top). "inline" — a
	 *  horizontal row (leading media, trailing footer), like a Table row.
	 *  @default "card" */
	orientation?: CardOrientation;
	/** Number of grid columns. >1 enables 2-D fluid hover across rows and columns.
	 *  @default 1 */
	columns?: number;
	/** "none" — borderless (default), separated only by subtle dividers.
	 *  "outlined" — draws a border: one shared frame when grouped, or one per
	 *  card when `separated`. @default "none" */
	border?: CardBorder;
	/** Split the group into individually-shaped cards with a gap between them
	 *  (a grid of tiles) instead of one continuous divided block. @default false */
	separated?: boolean;
	/** Enable the magnetic fluid-hover highlight. @default true */
	fluidHover?: boolean;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onclick'> {
	/** Makes the whole card an interactive target; fluid hover previews it.
	 *  Renders a stretched link when `href` is set, else a stretched button. */
	onclick?: () => void;
	href?: string;
	external?: boolean;
	/** Accessible name for the stretched link/button when the whole card is
	 *  clickable (the card's visible title isn't wired up automatically). */
	label?: string;
	/** Persistent selected state, on top of the transient fluid hover. */
	selected?: boolean;
	disabled?: boolean;
	/** Shows a dismiss (✕) button in the corner. */
	dismissible?: boolean;
	/** Keep the dismiss control hidden until the card is hovered or holds
	 *  focus — the default, so a permanent ✕ never competes with the content.
	 *  Pass false for an always-visible control. @default true */
	dismissOnHover?: boolean;
	onDismiss?: () => void;
	/** Pins the card to one step of the size ladder (see /docs/sizes) — compact
	 *  tightens type and padding. Omitted, it follows the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	/** Svelte: the card's full-bleed image, drawn by the card itself so server-rendered HTML
	 *  already has it (an inline card's leading image, a stacked card's top banner). Takes
	 *  the same fields as CardImage; use one or the other. */
	image?: CardImageProps;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export type CardPartProps<T extends HTMLElement = HTMLDivElement> = HTMLAttributes<T> & {
	ref?: T | null;
	children?: Snippet;
};

// ── CardMedia ────────────────────────────────────────────

export type CardLogo = string | [string, string];

export interface CardMediaProps {
	logo?: CardLogo;
	logoAlt?: string;
	icon?: IconComponent;
	size?: number;
	/** Draws the icon in the app's accent on an accent-tinted tile. Only on a
	 *  card with no hover fill (fluid hover off, or a card that isn't
	 *  clickable): under the highlight a coloured tile would compete with it,
	 *  so there the tile stays neutral. @default false */
	accent?: boolean;
	class?: string;
}

// ── CardImage ────────────────────────────────────────────

export interface CardImageProps {
	src: string;
	alt?: string;
	class?: string;
}

// ── CardFeature ──────────────────────────────────────────

export interface CardFeatureProps {
	icon?: IconComponent;
	title: string;
	description?: string;
}

// ── CardButton ───────────────────────────────────────────
// Self-contained action button for the footer (keeps Card free of a Button
// dependency, so it installs standalone). Renders an anchor when `href` is set.

export type CardButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link';

export const CARD_BUTTON_VARIANTS: Record<CardButtonVariant, string> = {
	primary: 'bg-foreground text-background hover:bg-foreground/90 active:bg-foreground/80',
	secondary: 'bg-accent text-foreground hover:bg-accent/80 active:bg-accent',
	ghost: 'text-muted-foreground hover:text-foreground hover:bg-hover active:bg-active',
	link: 'text-foreground underline-offset-4 hover:underline !px-0 !h-auto',
};

export interface CardButtonProps {
	children: Snippet;
	onclick?: () => void;
	href?: string;
	variant?: CardButtonVariant;
	icon?: IconComponent;
	iconPosition?: 'start' | 'end';
	/** Opens the href in a new tab and appends an outward arrow glyph. */
	external?: boolean;
	disabled?: boolean;
}
