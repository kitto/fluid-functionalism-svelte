// Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ d26eb157 (data and props)
import type { IconName } from '#lib/icon-context/index.js';

export interface SettingsSection {
	id: string;
	label: string;
	icon: IconName;
	description: string;
}

export const SECTIONS: SettingsSection[] = [
	{
		id: 'general',
		label: 'General',
		icon: 'settings',
		description: 'Workspace name, language, and region.',
	},
	{
		id: 'notifications',
		label: 'Notifications',
		icon: 'bell',
		description: 'What reaches your inbox and when.',
	},
	{
		id: 'appearance',
		label: 'Appearance',
		icon: 'palette',
		description: 'Theme and density for this device.',
	},
	{
		id: 'security',
		label: 'Security',
		icon: 'shield',
		description: 'Sign-in protection and active sessions.',
	},
	{ id: 'members', label: 'Members', icon: 'users', description: 'Who can access this workspace.' },
];

export interface SettingsDialogProps {
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** The section shown first. @default "general" */
	defaultSection?: string;
}

// Switches carry their own (required) label for assistive tech; the row
// already shows it, so the switch's copy is visually hidden.
export const SWITCH_LABEL_HIDDEN = '[&>span:last-child]:sr-only';

export const MEMBERS = [
	{ name: 'Jane Doe', email: 'jane@acme.com', role: 'owner' },
	{ name: 'Sam Park', email: 'sam@acme.com', role: 'admin' },
	{ name: 'Ravi Patel', email: 'ravi@acme.com', role: 'member' },
];
