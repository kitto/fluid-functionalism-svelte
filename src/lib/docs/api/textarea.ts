// Ported from mickadesign/fluid-functionalism lib/docs/api/textarea.ts @ d26eb157
// The API reference of /docs/textarea: its PropsTable and the API section of
// /docs/textarea.md both read these, so the two cannot drift.
import type { ApiTable, PropDef } from './types.js';

export const textareaProps: PropDef[] = [
	{
		name: 'size',
		type: '"default" | "compact"',
		description: 'Pins the text and padding to one step of the size ladder.',
	},
	{
		name: 'aria-invalid',
		type: 'boolean',
		description: 'Tints the hairline red until the field is focused.',
	},
	{
		name: 'disabled',
		type: 'boolean',
		default: 'false',
		description: 'Dims the field and drops its pointer events.',
	},
	// Svelte: `bind:value` and native event attributes, for upstream's value and onChange.
	{
		name: '...props',
		type: 'HTMLTextareaAttributes',
		description: 'Every native textarea attribute: bind:value, placeholder, rows, oninput.',
	},
];

/** The page's tables in page order, titled as on the page. */
export const apiReference: ApiTable[] = [{ title: 'Textarea', props: textareaProps }];
