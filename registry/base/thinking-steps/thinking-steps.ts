// Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 6c7bfa59
// Svelte: one component per file in this folder; this file keeps the types and the root's contexts.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { IconName } from '#lib/icon-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { BadgeColor } from '#lib/components/ui/badge/index.js';

// ─── Shared collapsible parts ───────────────────────────────────────────────
//
// ThinkingSteps and ThinkingStepDetails are both single collapsible sections,
// built directly on Base UI's Collapsible (Root/Trigger/Panel) with the
// library's Motion springs layered on top.

interface ThinkingStepsRootContextValue {
	/** Open state of the nearest ThinkingSteps root, for the header trigger/panel. */
	readonly open: boolean;
	/** Whether the nearest ThinkingSteps root is still running: its header shimmers. */
	readonly running: boolean;
}

const ThinkingStepsRootContext = Symbol('ThinkingStepsRootContext');

// Svelte: upstream's ThinkingStepsOpenContext and ThinkingStepsRunningContext, as one object
// whose fields are getters over the root's state.
export const setThinkingStepsContext = (value: ThinkingStepsRootContextValue) =>
	setContext(ThinkingStepsRootContext, value);

const noRoot: ThinkingStepsRootContextValue = { open: false, running: false };

export function useThinkingSteps(): ThinkingStepsRootContextValue {
	return getContext<ThinkingStepsRootContextValue | undefined>(ThinkingStepsRootContext) ?? noRoot;
}

/** Muted text after a label: a string or number, or a snippet. Svelte: React's ReactNode. */
export type ThinkingStepsMeta = string | number | Snippet;

export interface TriggerRowProps extends Omit<HTMLButtonAttributes, 'children' | 'class'> {
	open: boolean;
	/** Shimmer the label: the work behind this row is still going. */
	running?: boolean;
	/** Muted text after the label: a duration, a count. */
	meta?: ThinkingStepsMeta;
	children: Snippet;
	class?: string;
	ref?: HTMLElement | null;
}

export interface CollapsePanelProps {
	open: boolean;
	children: Snippet;
}

// ─── ThinkingSteps (root) ───────────────────────────────────────────────────

export interface ThinkingStepsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	/** Step on the size ladder. Wins over the surrounding SizeProvider and
	 *  propagates to every row inside. */
	size?: SizeVariant;
	defaultOpen?: boolean;
	/** Svelte: bindable (`bind:open`). */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** The work is still going. The header shimmers, and the list is open
	 *  while it runs and closes when it ends, until the reader opens or closes
	 *  it by hand: their choice then holds. Leave undefined for a list that
	 *  only follows `defaultOpen`. */
	running?: boolean;
	children: Snippet;
	ref?: HTMLDivElement | null;
}

// ─── ThinkingStepsHeader ────────────────────────────────────────────────────

export interface ThinkingStepsHeaderProps extends Omit<HTMLButtonAttributes, 'children' | 'class'> {
	children?: Snippet;
	/** Muted text after the label: how long it took, how many steps. */
	meta?: ThinkingStepsMeta;
	class?: string;
	ref?: HTMLElement | null;
}

// ─── ThinkingStepsContent ───────────────────────────────────────────────────

export interface ThinkingStepsContentProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'children'
> {
	children: Snippet;
	ref?: HTMLDivElement | null;
}

// ─── ThinkingStep ───────────────────────────────────────────────────────────

export type StepStatus = 'complete' | 'active' | 'pending' | 'upcoming' | 'error';

export interface ThinkingStepProps {
	icon?: IconName;
	showIcon?: boolean;
	label: string;
	description?: string;
	/** Muted text after the label: a duration, a count, a diff stat. */
	meta?: ThinkingStepsMeta;
	/** Turns the label into a link that opens in a new tab. Only `http(s)://`
	 *  addresses and paths starting with `/` are linked; any other value
	 *  renders the plain label. */
	href?: string;
	status?: StepStatus;
	delay?: number;
	isLast?: boolean;
	children?: Snippet;
	class?: string;
}

// ─── ThinkingStepDetails (nested collapsible) ───────────────────────────────

export interface ThinkingStepDetailsProps {
	summary: string;
	details?: string[];
	defaultOpen?: boolean;
	children?: Snippet;
	class?: string;
}

// ─── ThinkingStepSources ────────────────────────────────────────────────────

export interface ThinkingStepSourcesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	children: Snippet;
	ref?: HTMLDivElement | null;
}

// ─── ThinkingStepSource ─────────────────────────────────────────────────────

export interface ThinkingStepSourceProps {
	color?: BadgeColor;
	delay?: number;
	children: Snippet;
	class?: string;
}

// ─── ThinkingStepImage ──────────────────────────────────────────────────────

export interface ThinkingStepImageProps {
	src: string;
	alt?: string;
	caption?: string;
	delay?: number;
	class?: string;
}
