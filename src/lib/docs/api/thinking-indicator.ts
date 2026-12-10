// Ported from mickadesign/fluid-functionalism lib/docs/api/thinking-indicator.ts @ d26eb157
// The API reference of /docs/thinking-indicator: its PropsTables and the API section
// of /docs/thinking-indicator.md both read these, so the two cannot drift.
import type { ApiTable, PropDef } from './types.js';

export const indicatorProps: PropDef[] = [
	{
		name: 'size',
		type: '"default" | "compact"',
		default: 'from SizeProvider',
		description:
			'Step on the size ladder (see /docs/sizes). Wins over the surrounding SizeProvider.',
	},
	{
		name: 'showIcon',
		type: 'boolean',
		default: 'true',
		description:
			'Show the morphing circle⇄infinity glyph before the label. Set to false for a text-only indicator.',
	},
];

/** The page's tables in page order, titled as on the page. */
export const apiReference: ApiTable[] = [{ title: 'ThinkingIndicator', props: indicatorProps }];
