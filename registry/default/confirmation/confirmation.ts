// Ported from mickadesign/fluid-functionalism registry/default/confirmation.tsx @ 033f95e7 (types)
import type { Snippet } from 'svelte';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { IconName } from '#lib/icon-context/index.js';
import type { BannerProps } from '#lib/components/ui/banner/index.js';

export type ConfirmationState = 'requested' | 'approved' | 'denied';

// Every other Banner prop passes through: `status`, `contrast`, `class`.
// Svelte: `title` and `description` take a string or a snippet, for upstream's ReactNode.
export interface ConfirmationProps extends Omit<
	BannerProps,
	'title' | 'icon' | 'children' | 'role'
> {
	/** The question, phrased so Approve and Deny answer it: "Run pnpm build?". */
	title: string | Snippet;
	/** What approving does, or why it is being asked. */
	description?: string | Snippet;
	/** Icon naming the action, in place of the Banner's info icon. */
	icon?: IconName;
	/** `requested` shows the buttons; `approved` and `denied` show the answer. */
	state?: ConfirmationState;
	onApprove?: () => void;
	onDeny?: () => void;
	approveLabel?: string;
	denyLabel?: string;
	/** Text shown in place of the buttons once approved. */
	approvedLabel?: string;
	/** Text shown in place of the buttons once denied. */
	deniedLabel?: string;
	/** Step on the size ladder. Wins over the surrounding SizeProvider. */
	size?: SizeVariant;
}
