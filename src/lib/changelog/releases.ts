// Ported from mickadesign/fluid-functionalism lib/changelog/parse.ts @ d26eb157 (the entry kinds and links)
// Svelte: reads only what the release marks need from each release in content/changelog/
// (its month, and each entry's kind and link). Upstream's full parser, which checks the file's
// shape and keeps each entry's sentence, refs and diff, ports with the changelog page.

export const CHANGE_KINDS = ['new', 'breaking', 'updated'] as const;
export type ChangeKind = (typeof CHANGE_KINDS)[number];

export interface ChangeEntry {
	kind: ChangeKind;
	/** A site route (`/docs/banner`), or null for a change that spans many
	 *  components (a bold label in the file). */
	href: string | null;
}

export interface Release {
	/** `YYYY-MM`, the month the release covers. */
	month: string;
	entries: ChangeEntry[];
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;
const HEADINGS: Record<string, ChangeKind> = {
	Breaking: 'breaking',
	New: 'new',
	Updated: 'updated',
};

export function readRelease(source: string, file = 'release.md'): Release {
	const front = FRONTMATTER.exec(source);
	const month = front && /^month:\s*(\d{4}-\d{2})\s*$/m.exec(front[1])?.[1];
	if (!front || !month) throw new Error(`${file}: missing the frontmatter's \`month\``);
	const entries: ChangeEntry[] = [];
	let kind: ChangeKind | null = null;
	for (const line of source.slice(front[0].length).split(/\r?\n/)) {
		const heading = /^## (.+)$/.exec(line);
		if (heading) {
			kind = HEADINGS[heading[1].trim()] ?? null;
			if (!kind) throw new Error(`${file}: unknown section \`${heading[1]}\``);
			continue;
		}
		// An entry is a top-level bullet: `- [Name](/route): …` or `- **Name**: …`.
		if (!kind || !line.startsWith('- ')) continue;
		const link = /^- \[[^\]]+\]\((\/[^)\s]*)\)/.exec(line);
		entries.push({ kind, href: link ? link[1] : null });
	}
	return { month, entries };
}

/** The docs slug an entry links to, if it links to a docs page. */
export function entrySlug(entry: ChangeEntry): string | undefined {
	return entry.href ? /^\/docs\/([^/#?]+)/.exec(entry.href)?.[1] : undefined;
}
