// Fixture data for tests/command-menu.test.ts: upstream's ITEMS.
import type { CommandMenuItemData } from '#lib/components/ui/command-menu/index.js';

export const ITEMS: CommandMenuItemData[] = [
	{
		value: 'new',
		label: 'New file',
		description: 'Blank document',
		keywords: ['create'],
		group: 'Actions',
	},
	{ value: 'theme', label: 'Toggle dark mode', group: 'Actions' },
	{ value: 'locked', label: 'Export', group: 'Actions', disabled: true },
	{ value: 'home', label: 'Home', group: 'Go to' },
	{ value: 'calendar', label: 'Calendar', group: 'Go to' },
];
