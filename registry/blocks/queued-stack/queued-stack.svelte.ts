// Ported from mickadesign/fluid-functionalism registry/blocks/queued-stack.tsx @ 033f95e7 (constants, hooks and props)
// Svelte: the component is queued-stack.svelte beside this file.
import type { QueuedMessage } from '#lib/components/ui/input-message/index.js';
import { useSizeVariant } from '#lib/size-context/index.js';

// Card height per ladder step — the compact step drops the card with it.
export const QUEUE_CARD_H = 44;
export const QUEUE_CARD_H_COMPACT = 38;
export const STACK_PEEK = 12;
export const STACK_SCALE = 0.05;
export const STACK_GAP = 8;
export const STACK_MAX_PEEK = 2;

/** The stack's card height at the current site-wide size step. */
// Svelte: returns a getter, read it inside an effect or template to follow the size step.
export function useQueueCardHeight(): () => number {
	const variant = useSizeVariant();
	return () => (variant() === 'compact' ? QUEUE_CARD_H_COMPACT : QUEUE_CARD_H);
}

/** Height of the collapsed pile — consumers reserve transcript padding with it. */
export function collapsedStackHeight(count: number, cardH: number) {
	return cardH + Math.min(Math.max(count - 1, 0), STACK_MAX_PEEK) * STACK_PEEK;
}

export interface QueuedStackProps {
	queue: QueuedMessage[];
	/** Fired with the reordered queue while dragging a card between slots. */
	onQueueChange: (queue: QueuedMessage[]) => void;
	/** Pull a card back into the composer (✎ button / double-click). */
	onEdit: (item: QueuedMessage) => void;
	/** Remove a card (× button). */
	onRemove: (item: QueuedMessage) => void;
	/** Distance from the container's bottom edge (usually composer height + 8). */
	bottom: number;
	/** Optional shared-layout id per card so a dispatching card can morph into
	 *  its sent bubble. Only applied to text-only cards while no drag is in
	 *  progress — layout projection fights the drag transform otherwise. */
	morphLayoutId?: (item: QueuedMessage) => string;
}
