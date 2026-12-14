// Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ d26eb157
// Svelte: one component per file in this folder; this file keeps the types and the exit context.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { DialogRootActions } from '@mattpilott/base-ui-svelte/dialog';

export const DIALOG_OFFSET = 4;

export interface DialogProps {
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	modal?: boolean;
	children?: Snippet;
}

export type DialogActions = DialogRootActions;

// Lets DialogContent release the held unmount once its exit spring ends.
interface DialogExit {
	readonly open: boolean;
	actionsRef: { current: DialogActions | null };
}
const DialogExitContext = Symbol('DialogExitContext');
export const setDialogExitContext = (value: DialogExit) => setContext(DialogExitContext, value);
export const useDialogExit = () => getContext<DialogExit | undefined>(DialogExitContext) ?? null;

/** What a `render` snippet receives from the trigger or the close: spread it
 *  onto the element (a Button) and render `children` inside. */
export type DialogSlotRenderProps = Record<string | symbol, unknown> & { children?: Snippet };

// Trigger and Close compose either way: `render` (the library's composition
// API, shared with DropdownTrigger) as a tag name or a snippet.
// Plain button attributes, which both the trigger and the close accept —
// their state-typed class/style function forms stay off the public surface.
// Svelte: no `asChild` (see DIVERGENCES.md).
export interface DialogSlotProps extends Omit<HTMLButtonAttributes, 'children'> {
	/** Element to render as the control: a tag name, or a snippet that spreads
	 *  its props onto e.g. a Button. */
	render?: string | Snippet<[DialogSlotRenderProps]>;
	children?: Snippet;
	ref?: HTMLElement | null;
}

export interface DialogContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	/** Width: sm 400, lg 540, xl 880 (each one notch narrower in compact
	 *  regions). `xl` is the canvas for composed layouts — a sidebar beside
	 *  a panel — which usually pair it with `class="p-0"` and a fixed
	 *  height. */
	size?: 'sm' | 'lg' | 'xl';
	/** Portal target. When set, the overlay and panel render inside this element
	 *  (positioned `absolute`) instead of covering the viewport (`fixed`). Pair
	 *  with a `position: relative; overflow: hidden` container — and usually
	 *  `<Dialog modal={false}>` — to scope a dialog to a bounded region, e.g. a
	 *  docs preview. Defaults to the document body / full-viewport behaviour. */
	container?: HTMLElement | null;
	/** The ✕ in the top-right corner. Drop it when the content has its own
	 *  way out, e.g. a command menu that closes on Escape and on a pick.
	 *  @default true */
	showCloseButton?: boolean;
	/** Where the panel sits: centered, or anchored 12dvh from the top so a
	 *  panel whose height follows its content (a command menu) keeps its top
	 *  edge still. @default "center" */
	position?: 'center' | 'top';
	children?: Snippet;
	ref?: HTMLDivElement | null;
}

export type DialogTriggerProps = DialogSlotProps;
export type DialogCloseProps = DialogSlotProps;
