// Ported from mickadesign/fluid-functionalism tests/changelog.test.ts @ d26eb157 (latestMarks)
// Svelte: only the release marks are ported; the parser's format checks, /changelog.md and the
// migration prompts port with the changelog page. Releases are passed as a map of file contents
// (load.server.ts reads them through Vite) instead of a temp directory.
import { describe, expect, it, vi } from 'vitest';
import {
	AHEAD_OF_RELEASE,
	latestMarks,
	loadReleases,
	recentNew,
} from '../src/lib/changelog/load.server.js';
import { componentList, systemNavList } from '../src/lib/docs/components.js';

const docSlugs = new Set([...componentList, ...systemNavList].map((e) => e.slug));

describe('changelog releases', () => {
	it('has at least one release, every file named after its month', () => {
		const releases = loadReleases();
		expect(releases.length).toBeGreaterThan(0);
		const linked = releases.flatMap(({ entries }) =>
			entries.flatMap((e) => (e.href ? [/^\/docs\/([^/#?]+)/.exec(e.href)?.[1]] : [])),
		);
		expect(linked.filter((slug) => slug && !docSlugs.has(slug))).toEqual([]);
	});
});

describe('latestMarks', () => {
	const release = (month: string, body: string) =>
		`---\nmonth: ${month}\ntitle: A month\n---\n\n${body}`;
	const dirWith = (files: Record<string, string>) =>
		Object.fromEntries(
			Object.entries(files).map(([name, text]) => [`/content/changelog/${name}`, text]),
		);

	it("marks the latest release's Updated and Breaking docs pages, never its New ones", () => {
		const dir = dirWith({
			'2026-08.md': release('2026-08', '## New\n\n- [Badge](/docs/badge): Old news. (#1)\n'),
			'2026-09.md': release(
				'2026-09',
				[
					'## New',
					'',
					'- [Combobox](/docs/combobox): A field. (#2)',
					'',
					'## Updated',
					'',
					'- [Select](/docs/select#sizes): A fix. (#3)',
					'- [Combobox](/docs/combobox): Counted once, as New. (#4)',
					'- [Showcase](/): Not a docs page. (#5)',
					'',
				].join('\n'),
			),
		});
		expect(latestMarks(dir, [])).toEqual({ updated: ['select'], ahead: [] });
	});

	it('badges pages listed ahead of the next release, until that release lands', () => {
		const ahead = [{ month: '2026-10', slugs: ['banner'] }];
		const september = release('2026-09', '## Updated\n\n- [Banner](/docs/banner): A fix. (#1)\n');
		const october = release(
			'2026-10',
			'## New\n\n- [Banner](/docs/banner): A status message. (#2)\n',
		);
		const before = dirWith({ '2026-09.md': september });
		const after = dirWith({ '2026-09.md': september, '2026-10.md': october });
		// Ahead of its release it is New, not Updated; once October lands, the
		// ahead list lapses and the New mark with it.
		expect(latestMarks(before, ahead)).toEqual({ updated: [], ahead: ['banner'] });
		expect(latestMarks(after, ahead)).toEqual({ updated: [], ahead: [] });
	});

	it('lists only real docs pages ahead of a release', () => {
		for (const { month, slugs } of AHEAD_OF_RELEASE) {
			expect(month).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
			expect(slugs.filter((slug) => !docSlugs.has(slug))).toEqual([]);
		}
	});

	it('dots every page added since NEW_SINCE, past its own release', () => {
		const dir = dirWith({
			'2026-09.md': release('2026-09', '## New\n\n- [Badge](/docs/badge): Too early. (#1)\n'),
			'2026-10.md': release(
				'2026-10',
				'## New\n\n- [Banner](/docs/banner): A status message. (#2)\n- [Starter](/): Not a docs page. (#3)\n\n## Updated\n\n- [Select](/docs/select): A fix. (#4)\n',
			),
		});
		const ahead = [
			{ month: '2026-09', slugs: ['card'] },
			{ month: '2026-11', slugs: ['field'] },
		];
		expect(recentNew(dir, '2026-10', ahead).sort()).toEqual(['banner', 'field']);
	});

	it('costs the site its markers, never the page, on a malformed release', () => {
		const dir = dirWith({ '2026-09.md': 'no frontmatter' });
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			expect(latestMarks(dir)).toEqual({ updated: [], ahead: [] });
			expect(error).toHaveBeenCalledOnce();
		} finally {
			error.mockRestore();
		}
	});

	// Ours: the marks the site shows today, as in upstream's sidebar at this sha.
	it("dots this sha's recent pages and badges the ones ahead of the next release", () => {
		expect(recentNew().sort()).toEqual(
			[
				'banner',
				'breadcrumb',
				'calendar',
				'checkbox',
				'code-block',
				'context-menu',
				'data-table',
				'date-picker',
				'field',
				'icons',
				'input',
				'reveal',
				'textarea',
				'typography',
			].sort(),
		);
		expect(latestMarks().ahead).toEqual(AHEAD_OF_RELEASE[2].slugs);
	});
});
