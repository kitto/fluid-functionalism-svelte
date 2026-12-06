// Ported from mickadesign/fluid-functionalism registry/base/mobile-drawer.tsx @ 033f95e7 (types)
import type { Snippet } from 'svelte';
import type { DialogRootActions } from '@mattpilott/base-ui-svelte/dialog';

export interface MobileDrawerProps {
	open: boolean;
	onClose: () => void;
	children: Snippet;
	triggerRef?: { current: HTMLElement | null };
}

export type MobileDrawerActions = DialogRootActions;
