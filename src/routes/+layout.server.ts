import { getGitHubStars } from '#lib/github-stars.server.js';
import type { LayoutServerLoad } from './$types';

// The star count rides along so the panel's GitHub button paints with its
// number instead of widening when a client fetch lands (upstream's root layout).
export const load: LayoutServerLoad = async () => ({ stars: await getGitHubStars() });
