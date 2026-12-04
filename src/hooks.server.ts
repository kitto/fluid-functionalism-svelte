// Svelte-only. Fills app.html's head script with the accent presets as CSS values, from the
// same table the site reads (lib/accent.ts), so the script never keeps a copy of its own.
import type { Handle } from '@sveltejs/kit/hooks';
import { ACCENT_ORDER, accentCss } from '#lib/accent.js';

const ACCENT_PRESETS_JS = JSON.stringify(
	Object.fromEntries(ACCENT_ORDER.map((preset) => [preset, accentCss(preset, null)])),
);

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%ff.accentPresets%', ACCENT_PRESETS_JS),
	});
