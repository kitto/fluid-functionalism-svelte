// Ported from mickadesign/fluid-functionalism lib/docs/api/button.ts @ d26eb157
// Svelte: React's types read as Svelte's (Snippet for ReactNode, a tag name or snippet for
// render, class for className) and no asChild row, as .upstream/DIVERGENCES.md says.
// The API reference of /docs/button: its PropsTables and the API section
// of /docs/button.md both read these, so the two cannot drift.
import type { ApiTable, PropDef } from './types.js';

export const buttonProps: PropDef[] = [
	{
		name: 'variant',
		type: '"primary" | "secondary" | "tertiary" | "ghost" | "destructive"',
		default: '"primary"',
		description: 'Visual style of the button.',
	},
	{
		name: 'size',
		type: '"default" | "compact" | "icon" | "icon-compact"',
		default: 'from SizeProvider',
		description:
			'Step on the size ladder (36px default, 28px compact — see /docs/sizes). Legacy sm/md/lg values resolve as aliases.',
	},
	{
		name: 'loading',
		type: 'boolean',
		default: 'false',
		description: 'Shows a spinner and disables the button.',
	},
	{
		name: 'active',
		type: 'boolean',
		default: 'false',
		description:
			'Forces the pressed/held visual — e.g. while a dropdown or popover the button opened is showing.',
	},
	{ name: 'leadingIcon', type: 'IconComponent', description: 'Icon displayed before the label.' },
	{ name: 'trailingIcon', type: 'IconComponent', description: 'Icon displayed after the label.' },
	{
		name: 'shortcut',
		type: 'string | string[]',
		description:
			'Keyboard shortcut shown as key caps after the label ("⌘↵"), with a trailing icon\'s tighter right padding. Display only: bind the keys yourself.',
	},
	{
		name: 'render',
		type: 'string | Snippet',
		description:
			'A tag name (`render="a"` with the link\'s attributes on the Button), or a snippet that spreads the props it receives onto its element. The children stay the label.',
	},
	{ name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the button.' },
];

/** The page's tables in page order, titled as on the page. */
export const apiReference: ApiTable[] = [{ title: 'Button', props: buttonProps }];
