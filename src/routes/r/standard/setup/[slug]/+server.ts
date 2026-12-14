// Ported from mickadesign/fluid-functionalism app/r/standard/setup/[slug]/route.ts @ d26eb157
import { starterRoute } from '#lib/starter/route.js';

export const prerender = false;

// Every component and the visitor's settings, added to an existing app.
export const GET = starterRoute('setup', 'standard');
