import { getGitHubStars } from '#lib/github-stars.server.js';
import { latestMarks, recentNew } from '#lib/changelog/load.server.js';
import type { LayoutServerLoad } from './$types';

// The star count rides along so the panel's GitHub button paints with its
// number instead of widening when a client fetch lands (upstream's root layout).
// The release marks too: New and Updated follow the latest changelog release.
export const load: LayoutServerLoad = async () => ({
	stars: await getGitHubStars(),
	marks: { ...latestMarks(), recent: recentNew() },
});
