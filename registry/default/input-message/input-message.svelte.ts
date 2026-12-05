// Ported from mickadesign/fluid-functionalism registry/default/input-message.tsx @ 033f95e7 (types and hooks)
// Svelte: the components are `.svelte` files beside this one; this file keeps the types, the
// constants and the hooks they share.
import type { Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { HTMLAttributes, HTMLTextareaAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

/**
 * Measured layout height for one of the composer's collapsible regions
 * (attachments, queue, suggestions).
 *
 * These animate to a self-measured PIXEL height rather than `height: "auto"`:
 * framer resolves an "auto" target from the element's *visual* (transformed)
 * size, so under a scaled ancestor — the /demo card scales its slide — the
 * region springs out to scale× its real height and snaps back when "auto"
 * lands, which reads as the region ballooning and then correcting. Same
 * treatment as Accordion's content height.
 *
 * Returns a ref for the region's CONTENT element. The height it reports is the
 * clipping parent's scrollHeight, so inner margins count (the parent's
 * overflow-hidden makes it a block formatting context, so they don't collapse
 * out) and the value stays correct while the animated height is mid-flight.
 * Observing the child rather than the parent keeps the ResizeObserver out of a
 * feedback loop with that animation.
 * Svelte: the ref is an attachment, and the height a getter.
 */
export function useRegionHeight(): {
	ref: Attachment<HTMLElement>;
	readonly height: number | null;
} {
	let height = $state<number | null>(null);
	const ref: Attachment<HTMLElement> = (el) => {
		const sync = () => {
			const next = el.parentElement?.scrollHeight ?? el.offsetHeight;
			if (next > 0) height = next;
		};
		sync();
		const ro = new ResizeObserver(sync);
		ro.observe(el);
		return () => ro.disconnect();
	};
	return {
		ref,
		get height() {
			return height;
		},
	};
}

// Touch devices have no hover, so hover-revealed affordances (like a queued
// row's × button) would never appear. `(hover: none)` flags those so they can
// be shown persistently instead. SSR-safe: starts false, resolves on mount.
// Svelte: returns a getter.
export function useIsTouch(): () => boolean {
	let isTouch = $state(false);
	$effect(() => {
		const mq = window.matchMedia('(hover: none)');
		const update = () => {
			isTouch = mq.matches;
		};
		update();
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	});
	return () => isTouch;
}

export const DEFAULT_ACCEPT = 'image/png,image/jpeg,application/pdf';

// Queue item keys. A counter with a time prefix is unique within a page and,
// unlike the Web Crypto UUID helper, also works on plain-HTTP origins.
let queuedMessageCount = 0;
export const nextQueuedId = () =>
	`q-${Date.now().toString(36)}-${(queuedMessageCount++).toString(36)}`;

export interface InputMessageSlotContext {
	/** Opens the native file picker via the hidden `<input type="file">`.
	 *  Pass `acceptOverride` (e.g. `"image/*"`) to scope the picker to a
	 *  subset of the component's accept types just for this invocation. */
	openFilePicker: (acceptOverride?: string) => void;
	/** Currently-attached files (controlled). */
	files: File[];
}

/** Svelte: a snippet that receives the slot context, for upstream's node or render function. */
export type InputMessageSlot = Snippet<[InputMessageSlotContext]>;

/** A message held in the queue while the assistant is responding. Carries the
 *  trimmed text plus a snapshot of the files attached when it was queued, so
 *  double-click-to-edit can restore both. `id` is a stable key minted on enqueue. */
export interface QueuedMessage {
	id: string;
	text: string;
	files: File[];
}

export interface InputMessageProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'onchange' | 'children'
> {
	/** Step on the size ladder. Wins over the surrounding SizeProvider and
	 *  propagates to the composer's rows, buttons and queued messages. */
	size?: SizeVariant;
	/** Controlled textarea value. Svelte: bindable (`bind:value`). */
	value: string;
	/** Called with the new value on every textarea change. */
	onValueChange?: (value: string) => void;
	/** Fired when the user submits (Enter or the send button) and when a queued
	 *  message auto-dispatches. Receives the trimmed value, the attached files,
	 *  and — for auto-dispatched queue items — `meta.queuedId` (the originating
	 *  QueuedMessage id), so a consumer can e.g. morph the queued item into the
	 *  sent message via a shared-layout (`layoutId`) transition. */
	onSend?: (value: string, files: File[], meta?: { queuedId?: string }) => void;
	/** Placeholder text shown when the value is empty. */
	placeholder?: string;
	/** Content rendered in the bottom-left action area. Can be a function that
	 *  receives `{ openFilePicker, files }` to wire an attach button.
	 *  Svelte: a snippet, which receives that context. */
	leftSlot?: InputMessageSlot;
	/** Content rendered in the bottom-right action area, before the built-in
	 *  send button. Same render-fn shape as leftSlot. */
	rightSlot?: InputMessageSlot;
	/** Disables the textarea, send button, and drag-and-drop. */
	disabled?: boolean;
	/** Minimum visible rows before the textarea grows. */
	minRows?: number;
	/** Maximum visible rows before the textarea starts to scroll. */
	maxRows?: number;
	/** When false, clicking the surrounding container won't refocus the textarea. */
	clickToFocus?: boolean;
	/** Accessible label for the send button. */
	sendLabel?: string;
	/** Controlled list of attached files. When undefined, attachment behavior
	 *  is disabled (no drag-drop, no file input). */
	files?: File[];
	/** Called when files are added (drag-drop or picker) or removed. */
	onFilesChange?: (files: File[]) => void;
	/** Accepted MIME types as a comma-separated string. Defaults to PNG / JPEG / PDF. */
	accept?: string;
	/** Maximum number of files. Extra files are dropped when the limit is exceeded. */
	maxFiles?: number;
	/** Side of each preview tile in pixels. Defaults to 80. */
	filePreviewSize?: number;
	/** Extra props forwarded to the underlying textarea. */
	textareaProps?: Omit<
		HTMLTextareaAttributes,
		'value' | 'oninput' | 'onchange' | 'onkeydown' | 'disabled' | 'placeholder'
	>;
	/** Assistant response state. While it is busy (`"streaming"`, or
	 *  `"submitted"`: sent, nothing back yet), the send button becomes a Stop
	 *  control (empty draft) or a Queue action (non-empty draft); when it goes
	 *  back to `"idle"` or `"ready"` the next queued message auto-dispatches via
	 *  `onSend`. `"error"` is not busy and holds the queue: a failed reply never
	 *  sends the next message by itself. Clearing the error (back to `"idle"`
	 *  or `"ready"`) releases it, so queued messages still go out in order. The 4 values of the AI SDK's `useChat`
	 *  status pass straight through. Leave undefined to keep the legacy
	 *  send-immediately behavior. */
	status?: 'idle' | 'streaming' | 'submitted' | 'ready' | 'error';
	/** Fired when the Stop control is pressed (streaming, empty draft). The
	 *  consumer should halt the current response and flip `status` to `"idle"`,
	 *  which immediately dispatches the next queued message. */
	onStop?: () => void;
	/** Controlled queue of pending messages. Requires `status` to be controlled. */
	queue?: QueuedMessage[];
	/** Called when the queue changes (enqueue, edit, delete, reorder, dispatch). */
	onQueueChange?: (queue: QueuedMessage[]) => void;
	/** Render the built-in reorderable queue rows above the textarea. Set to
	 *  `false` to suppress them and render the queue yourself (e.g. as full-width
	 *  rows above the composer) — enqueue + auto-dispatch still run. */
	showQueue?: boolean;
	/** Previously-sent messages, oldest first. When the textarea is focused,
	 *  ArrowUp (caret on the first line) recalls the previous one and walks
	 *  backward through history; ArrowDown (caret on the last line) walks forward
	 *  toward the in-progress draft. Editing or sending exits history mode. */
	history?: string[];
	/** Suggested prompt rendered as the placeholder (with a Tab keycap) while
	 *  the draft is empty. Pressing Tab fills it into the composer — it doesn't
	 *  send. Takes precedence over `placeholder`. */
	placeholderSuggestion?: string;
	/** Suggested prompts listed under the action bar while the draft is empty.
	 *  ArrowDown moves a highlight into the list (focus stays in the textarea),
	 *  ArrowUp walks back up and out, Enter or click fills the highlighted
	 *  prompt into the composer. Typing collapses the list. */
	suggestions?: string[];
	/** Svelte: the container element, bindable (`bind:ref`), for forwardRef. */
	ref?: HTMLDivElement | null;
}
