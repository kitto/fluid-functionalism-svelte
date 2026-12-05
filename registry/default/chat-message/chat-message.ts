// Ported from mickadesign/fluid-functionalism registry/default/chat-message.tsx @ 033f95e7 (types)
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { AnimationOptions } from 'motion';
import type { MotionTarget } from '#lib/motion/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { RemoteFile } from '#lib/components/ui/file-thumbnail/index.js';

// Svelte: HTML attributes plus the motion props a consumer can override, for HTMLMotionProps.
interface ChatMessageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	/** Who sent the message. Drives alignment and bubble colour:
	 *  `user` → right-aligned accent bubble, `assistant` → left-aligned plain text. */
	from: 'user' | 'assistant';
	/** Optional attachments rendered as square thumbnails above the bubble:
	 *  Files from the composer, or `{ url, mediaType, filename? }` for files
	 *  that live at a URL (a saved conversation, an image the assistant made).
	 *  The second shape is the AI SDK's file part, so those pass straight in. */
	files?: (File | RemoteFile)[];
	/** Side length of each attachment thumbnail in pixels. Defaults to 64. */
	thumbnailSize?: number;
	/** Timestamp shown in the hover-revealed meta row, before the actions.
	 *  User-message only — ignored on assistant replies. Caller pre-formats it
	 *  (e.g. `"Wednesday 6:08 PM"`). */
	time?: string | Snippet;
	/** Icon-only action buttons shown in the hover-revealed meta row (e.g. copy,
	 *  edit, regenerate). Rendered next to the timestamp. */
	actions?: Snippet;
	/** Message body. When omitted the text bubble is dropped (attachment-only message). */
	children?: Snippet;
	/** Pins the message to one step of the size ladder (see /docs/sizes) —
	 *  compact tightens bubble type and padding. Omitted, it follows the
	 *  surrounding SizeProvider. */
	size?: SizeVariant;
	/** The entrance's first frame. `false` skips the entrance, for a message
	 *  already sent when the transcript first renders (AnimatePresence's
	 *  `initial={false}` upstream). */
	initial?: MotionTarget | false;
	animate?: MotionTarget;
	transition?: AnimationOptions;
	ref?: HTMLDivElement | null;
}

export type { ChatMessageProps, RemoteFile as ChatMessageFile };
