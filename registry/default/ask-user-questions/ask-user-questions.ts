// Ported from mickadesign/fluid-functionalism registry/default/ask-user-questions.tsx @ 6c7bfa59
// Svelte: the components are `ask-user-questions.svelte`, `row.svelte` and `shortcut-chip.svelte`;
// this file keeps the types and the module-level state they share.
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

export interface AskUserOption {
	id?: string;
	title: string;
	description?: string;
}

export interface AskUserQuestion {
	id?: string;
	title: string;
	/** Options to choose from. Optional only because a `freeText` question
	 *  has none; every other mode requires at least one. */
	options?: AskUserOption[];
	multiSelect?: boolean;
	allowOther?: boolean;
	otherPlaceholder?: string;
	skippable?: boolean;
	nextLabel?: string;
	/** Visual layout for each option row.
	 *  - "inline" (default): title and description on one line.
	 *  - "stacked": title above, description below — useful when descriptions
	 *    are long enough to wrap. */
	layout?: 'inline' | 'stacked';
	/** Which side of the row the numbered chip sits on.
	 *  - "right" (default): chip on the right; the single-select submit
	 *    arrow overlays it on hover/focus.
	 *  - "left": chip on the left, before the body. The submit arrow
	 *    still appears on the right edge of the row, so the action
	 *    affordance stays where the eye expects it.
	 *  Works with every other option (single/multi-select, allowOther,
	 *  inline/stacked layout). */
	chipPosition?: 'left' | 'right';
	/** Render a single multi-line textarea as the *only* answer, with no
	 *  option rows — for open-ended prompts (a name, a description, free
	 *  comments). Distinct from `allowOther`, which appends a free-text row
	 *  *alongside* options. The field auto-focuses when the question appears;
	 *  ⌘/⌃+Enter (or the bottom submit button) commits, and the answer is
	 *  returned in `otherText`. `options` is ignored when this is set. */
	freeText?: boolean;
	/** Placeholder for the `freeText` textarea. */
	freeTextPlaceholder?: string;
	/** Whether the `freeText` field starts at multi-line height. Defaults to
	 *  `true` — a taller field that invites a few sentences. Set `false` for a
	 *  single-line field (one row tall) where a short answer is expected;
	 *  plain Enter then submits instead of inserting a newline. Either way the
	 *  textarea still grows to fit longer content as it wraps. */
	freeTextMultiline?: boolean;
	/** Validate the `freeText` value when the user tries to submit (button or
	 *  ⌘/⌃+Enter). Return an error message to block submission and surface it in
	 *  the footer; return null/undefined to allow it. The error clears as soon
	 *  as the user edits the field. */
	freeTextValidate?: (value: string) => string | null | undefined;
}

export interface AskUserAnswer {
	questionId: string;
	selectedIds: string[];
	otherText?: string;
	skipped?: boolean;
}

export interface AskUserQuestionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> {
	questions: AskUserQuestion[];
	/** Svelte: bindable (`bind:currentIndex`). */
	currentIndex?: number;
	defaultCurrentIndex?: number;
	onCurrentIndexChange?: (index: number) => void;
	/** Svelte: bindable (`bind:answers`). */
	answers?: Record<string, AskUserAnswer>;
	defaultAnswers?: Record<string, AskUserAnswer>;
	onAnswersChange?: (answers: Record<string, AskUserAnswer>) => void;
	onComplete?: (answers: Record<string, AskUserAnswer>) => void;
	onSkip?: (questionId: string, currentIndex: number) => void;
	skipLabel?: string;
	/** Pins the flow to one step of the size ladder (default 36px, compact
	 *  28px — see /docs/sizes). Omitted, it follows the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

// One empty list for a question without options, so `options` keeps its
// identity across renders and the memos and effects keyed on it hold.
export const NO_OPTIONS: AskUserOption[] = [];

export function questionKey(q: AskUserQuestion, i: number) {
	return q.id ?? `q-${i}`;
}

export function optionKey(o: AskUserOption, i: number) {
	return o.id ?? `o-${i}`;
}

// Mounted-instance registry for the document-level 1-9 shortcut. The listener
// has to be global (digits should work without focus in the card), but only ONE
// instance may answer a keypress: the one containing focus, or — when focus is
// outside every instance — the most recently mounted one. Without this,
// stacked instances (e.g. docs demos) would all answer the same digit.
export const mountedInstances: HTMLElement[] = [];

// True while a Row's mousedown handler is programmatically redirecting focus
// to the row (see Row's onMouseDown). Chrome reports script-initiated focus as
// :focus-visible, so without this flag every mouse click would light up the
// keyboard focus ring. Set/cleared synchronously around the focus() call —
// focus events dispatch synchronously, so a module-level flag is safe.
// Svelte: an object, since an imported `let` cannot be assigned.
export const pointerFocusRedirect = { current: false };
