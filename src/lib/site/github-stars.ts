// Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ 6c7bfa59 (GitHubStarsContext, formatStars)
// Svelte: the count comes from the build (src/routes/+layout.server.ts). Upstream's client
// fallback through /api/stars has no counterpart on a prerendered site: an empty count
// stays empty until the next build.
import { getContext, setContext } from 'svelte';

export const REPO_URL = 'https://github.com/kitto/fluid-functionalism-svelte';

const GitHubStarsContext = Symbol('GitHubStarsContext');

/** Svelte: GitHubStarsProvider. A getter, read where the count shows. */
export function setGitHubStars(stars: () => number | null) {
	setContext(GitHubStarsContext, stars);
}

export function useGitHubStars(): () => number | null {
	return getContext<(() => number | null) | undefined>(GitHubStarsContext) ?? (() => null);
}

export function formatStars(n: number): string {
	if (n >= 1000) {
		const k = n / 1000;
		return k % 1 === 0 ? `${k}k` : `${k.toFixed(1)}k`;
	}
	return String(n);
}
