// Ported from mickadesign/fluid-functionalism app/r/standard/starter/[slug]/route.ts @ 033f95e7
import { starterRoute } from '#lib/starter/route.js';

export const prerender = false;

// A new SvelteKit app with every component and the visitor's settings: see
// buildStarterPrompt in src/lib/docs/install-prompt.ts for the commands.
export const GET = starterRoute('starter', 'standard');
