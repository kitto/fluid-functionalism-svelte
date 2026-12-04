// Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ 6c7bfa59
// Svelte: one component per file in this folder; this file keeps the types and the contexts.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { FluidHoverActiveStore } from '#lib/hooks/use-fluid-hover.svelte.js';
import type { SizeVariant } from '#lib/size-context/index.js';

// ─── Contexts ────────────────────────────────────────────────────────────────

export interface ItemRect {
	top: number;
	left: number;
	width: number;
	height: number;
}

export interface AccordionGroupContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/** Svelte: `owner`, on an unregister, is the element that registered, so a slot another item
	 *  now holds stays (Svelte runs one item's cleanup and re-run before the next item's). */
	registerFullItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/** Read per trigger with `useFluidHoverSelect`. */
	activeStore: FluidHoverActiveStore;
	grouped: true;
	remeasure: () => void;
	readonly openValues: Set<string>;
}

const AccordionGroupContext = Symbol('AccordionGroupContext');

export const setAccordionGroupContext = (value: AccordionGroupContextValue) =>
	setContext(AccordionGroupContext, value);

export function useAccordionGroup() {
	return getContext<AccordionGroupContextValue | undefined>(AccordionGroupContext) ?? null;
}

export interface AccordionItemContextValue {
	readonly index?: number;
	readonly value: string;
	readonly isOpen: boolean;
	/** Svelte: the trigger hands its wrapper element up (React: a ref the item owns). */
	setTrigger: (element: HTMLDivElement | null) => void;
	/** Standalone items carry the group's choice themselves. */
	readonly highlight: 'trigger' | 'item';
}

const AccordionItemContext = Symbol('AccordionItemContext');

export const setAccordionItemContext = (value: AccordionItemContextValue) =>
	setContext(AccordionItemContext, value);

export function useAccordionItemContext() {
	const ctx = getContext<AccordionItemContextValue | undefined>(AccordionItemContext);
	if (!ctx)
		throw new Error('AccordionTrigger/AccordionContent must be used within an AccordionItem');
	return ctx;
}

const StandaloneOpenContext = Symbol('StandaloneOpenContext');
const noStandalone = { openValues: new Set<string>() };

// Svelte: an object with a getter over the standalone root's open values.
export const setStandaloneOpenContext = (value: { readonly openValues: Set<string> }) =>
	setContext(StandaloneOpenContext, value);

export function useStandaloneOpen(): { readonly openValues: Set<string> } {
	return (
		getContext<{ readonly openValues: Set<string> } | undefined>(StandaloneOpenContext) ??
		noStandalone
	);
}

// ─── AccordionGroup ──────────────────────────────────────────────────────────

export type AccordionGroupSingleProps = {
	type?: 'single';
	/** Svelte: bindable (`bind:value`). */
	value?: string;
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	collapsible?: boolean;
};

export type AccordionGroupMultipleProps = {
	type: 'multiple';
	/** Svelte: bindable (`bind:value`). */
	value?: string[];
	defaultValue?: string[];
	onValueChange?: (value: string[]) => void;
};

export type AccordionGroupProps = Omit<
	HTMLAttributes<HTMLDivElement>,
	'children' | 'defaultValue' | 'onfocus' | 'onblur'
> & {
	children: Snippet;
	/** Pins the group's rows to one step of the size ladder (default 36px,
	 *  compact 28px — see /docs/sizes). Omitted, they follow the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	/** What an open item tints. "item" paints the row and its panel as one
	 *  block, and holds while it stays open. "trigger" scopes the fill to the
	 *  row and shows it on hover only, leaving the panel on the page's own
	 *  surface — the way a sidebar row highlights without colouring its
	 *  sub-tree. @default "item" */
	highlight?: 'trigger' | 'item';
	ref?: HTMLDivElement | null;
} & (AccordionGroupSingleProps | AccordionGroupMultipleProps);

// ─── Accordion (Standalone) ──────────────────────────────────────────────────

export interface AccordionProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'children' | 'defaultValue'
> {
	children: Snippet;
	type?: 'single' | 'multiple';
	collapsible?: boolean;
	defaultValue?: string | string[];
	/** Svelte: bindable (`bind:value`). */
	value?: string | string[];
	onValueChange?: ((value: string) => void) | ((value: string[]) => void);
	/** Pins the accordion's rows to one step of the size ladder (default 36px,
	 *  compact 28px — see /docs/sizes). Omitted, they follow the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

// ─── AccordionItem ───────────────────────────────────────────────────────────

export interface AccordionItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	value: string;
	index?: number;
	disabled?: boolean;
	/** Standalone equivalent of AccordionGroup's prop: what an open item
	 *  tints. Ignored inside a group, which decides for all its rows.
	 *  @default "item" */
	highlight?: 'trigger' | 'item';
	children: Snippet;
	ref?: HTMLDivElement | null;
}

// ─── AccordionTrigger ────────────────────────────────────────────────────────

export interface AccordionTriggerProps extends Omit<HTMLButtonAttributes, 'children' | 'class'> {
	children: Snippet;
	class?: string;
	ref?: HTMLElement | null;
}

// ─── AccordionContent ────────────────────────────────────────────────────────

export interface AccordionContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	children: Snippet;
	ref?: HTMLDivElement | null;
}
