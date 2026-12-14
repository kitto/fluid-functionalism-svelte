// Ported from mickadesign/fluid-functionalism lib/changelog/load.ts @ d26eb157
import { entrySlug, readRelease, type ChangeKind, type Release } from './releases.js';
import type { ReleaseMarks } from './marks.svelte.js';

// Server only: reads content/changelog/ for the root layout's New and Updated markers.
// Svelte: the release files come in through Vite at build (the site is prerendered), not
// read from disk per request, so there is no per-server cache.

const FILES = import.meta.glob<string>('/content/changelog/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
});
const FILE = /(\d{4}-\d{2})\.md$/;

/** Every release, newest month first. Throws on a malformed file. */
export function loadReleases(files: Record<string, string> = FILES): Release[] {
	return Object.keys(files)
		.filter((path) => FILE.test(path))
		.sort()
		.reverse()
		.map((path) => {
			const name = path.slice(path.lastIndexOf('/') + 1);
			const release = readRelease(files[path], `content/changelog/${name}`);
			if (release.month !== FILE.exec(name)![1]) {
				throw new Error(`content/changelog/${name}: \`month\` does not match the file name`);
			}
			return release;
		});
}

export interface AheadOfRelease {
	/** The month the pages landed in: `YYYY-MM`. */
	month: string;
	slugs: string[];
}

/** Docs pages that landed after the latest release, badged New ahead of the
 *  release that will list them. An entry lapses on its own once a release
 *  for its month exists, so nothing needs undoing on release day. The
 *  sidebar dots them too, so a new page is marked from the day it lands. */
export const AHEAD_OF_RELEASE: AheadOfRelease[] = [
	// Merged in October 2026; the October release ships Friday 2026-11-06.
	{ month: '2026-10', slugs: ['banner', 'typography', 'reveal', 'calendar', 'date-picker'] },
	{
		month: '2026-11',
		slugs: ['field', 'checkbox', 'input', 'textarea', 'breadcrumb', 'context-menu', 'data-table'],
	},
	{ month: '2026-12', slugs: ['icons'] },
];

/** The first month whose new pages the sidebar dots (recentNew below). */
export const NEW_SINCE = '2026-10';

/** The doc slugs the latest release marks: Updated for its Updated and
 *  Breaking entries (a page it lists as New is not also Updated), plus the
 *  pages listed ahead of the next release. Only the ahead pages get a New
 *  dot or badge (useReleaseMarks in marks.svelte.ts), so New means
 *  landed this month. */
export function latestMarks(
	files: Record<string, string> = FILES,
	ahead = AHEAD_OF_RELEASE,
): ReleaseMarks {
	let marks: ReleaseMarks = { updated: [], ahead: [] };
	try {
		const latest = loadReleases(files)[0];
		const pending = ahead.filter((a) => !latest || a.month > latest.month).flatMap((a) => a.slugs);
		if (latest) {
			const slugs = (kinds: ChangeKind[]) =>
				latest.entries
					.filter((e) => kinds.includes(e.kind))
					.map(entrySlug)
					.filter((slug): slug is string => !!slug);
			const added = slugs(['new']);
			marks = {
				updated: slugs(['updated', 'breaking']).filter(
					(s) => !added.includes(s) && !pending.includes(s),
				),
				ahead: pending,
			};
		} else marks = { updated: [], ahead: pending };
	} catch (error) {
		// Every route's layout calls this: a missing or malformed release
		// costs the site its markers, never the page.
		// tests/changelog-marks.node.test.ts still fails on a malformed file.
		console.error('[changelog] New and Updated markers skipped:', error);
	}
	return marks;
}

/** Every docs page added since NEW_SINCE: the New entries of each release
 *  from that month on, plus the pages listed ahead of a release. The sidebar
 *  dots these, so a page stays marked past its own release; the New badges
 *  elsewhere keep the narrower latestMarks().ahead. */
export function recentNew(
	files: Record<string, string> = FILES,
	since = NEW_SINCE,
	ahead = AHEAD_OF_RELEASE,
): string[] {
	const slugs = new Set<string>();
	try {
		for (const release of loadReleases(files)) {
			if (release.month < since) continue;
			for (const e of release.entries) {
				const slug = e.kind === 'new' ? entrySlug(e) : undefined;
				if (slug) slugs.add(slug);
			}
		}
	} catch (error) {
		console.error('[changelog] Recent New dots skipped:', error);
	}
	for (const a of ahead) if (a.month >= since) a.slugs.forEach((slug) => slugs.add(slug));
	return [...slugs];
}
