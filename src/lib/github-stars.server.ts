// Ported from mickadesign/fluid-functionalism lib/github-stars.ts @ 033f95e7
// Svelte: the site is prerendered, so the count is read once per build (the root
// +layout.server.ts), where upstream reads it per request with a 60s cache. The repo is
// this port's: its registry is what the install prompt and the docs install.
export const REPO = 'kitto/fluid-functionalism-svelte';

/**
 * The repo's GitHub star count, or null when GitHub can't say. Capped at
 * 1.5s, since the root layout waits on it: a slow GitHub costs the count,
 * not the page.
 */
export async function getGitHubStars(fetcher: typeof fetch = fetch): Promise<number | null> {
	try {
		const res = await fetcher(`https://api.github.com/repos/${REPO}`, {
			headers: { Accept: 'application/vnd.github.v3+json' },
			signal: AbortSignal.timeout(1500),
		});
		if (!res.ok) return null;
		const data = await res.json();
		return typeof data?.stargazers_count === 'number' ? data.stargazers_count : null;
	} catch {
		return null;
	}
}
