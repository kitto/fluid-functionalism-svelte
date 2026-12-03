// Ported from mickadesign/fluid-functionalism lib/docs/api/radio-group.ts @ 6c7bfa59
// The API reference of /docs/radio-group: its PropsTables and the API section
// of /docs/radio-group.md both read these, so the two cannot drift.
import type { ApiTable, PropDef } from './types.js';

export const groupProps: PropDef[] = [
	{
		name: 'selectedIndex',
		type: 'number',
		description: 'Index of the currently selected item.',
	},
	// Svelte: a snippet, for upstream's ReactNode.
	{ name: 'children', type: 'Snippet', description: 'RadioItem children.' },
];

export const itemProps: PropDef[] = [
	{ name: 'label', type: 'string', description: 'Text label for the radio item.' },
	{ name: 'index', type: 'number', description: 'Position index within the group.' },
	{ name: 'selected', type: 'boolean', description: 'Whether this item is selected.' },
	{ name: 'onSelect', type: '() => void', description: 'Called when this item is selected.' },
	// Svelte: only the Base UI flavor is ported.
	{
		name: 'value',
		type: 'string',
		description:
			'Optional value forwarded to the underlying Base UI primitive for form integration.',
	},
];

/** The page's tables in page order, titled as on the page. */
export const apiReference: ApiTable[] = [
	{ title: 'RadioGroup', props: groupProps },
	{ title: 'RadioItem', props: itemProps },
];
