// Ported from mickadesign/fluid-functionalism lib/changelog/marks.tsx @ d26eb157
import { getContext, setContext } from 'svelte';

/** The doc slugs the latest changelog release marks, read on the server by
 *  latestMarks() in load.server.ts. The one source for every New and
 *  Updated marker on the site. */
export interface ReleaseMarks {
	/** Updated or Breaking in the latest release, minus what it lists as New. */
	updated: string[];
	/** Landed after the latest release: badged New until the release that
	 *  lists them (AHEAD_OF_RELEASE in load.server.ts). */
	ahead: string[];
	/** Added since NEW_SINCE, across releases (recentNew in
	 *  load.server.ts): the sidebar's dots. */
	recent?: string[];
}

export interface MarkLookup {
	/** Landed since the latest release (the ahead list), not the release's
	 *  own New entries, so the New badges and the sidebar's dots only mark
	 *  what is new this month. */
	isNew: (slug: string) => boolean;
	isUpdated: (slug: string) => boolean;
	/** Added since NEW_SINCE, so the sidebar keeps dotting a page for a
	 *  while after the release that lists it. */
	isRecent: (slug: string) => boolean;
}

const NONE: MarkLookup = { isNew: () => false, isUpdated: () => false, isRecent: () => false };
const KEY = Symbol('release-marks');

export function lookupMarks(marks: ReleaseMarks): MarkLookup {
	const ahead = new Set(marks.ahead);
	const updated = new Set(marks.updated);
	const recent = new Set(marks.recent);
	return {
		isNew: (slug) => ahead.has(slug),
		isUpdated: (slug) => updated.has(slug),
		isRecent: (slug) => recent.has(slug),
	};
}

/** The provider: the root layout passes the marks its server load read. */
export function setReleaseMarks(marks: () => ReleaseMarks): void {
	const lookup = $derived(lookupMarks(marks()));
	setContext<MarkLookup>(KEY, {
		isNew: (slug) => lookup.isNew(slug),
		isUpdated: (slug) => lookup.isUpdated(slug),
		isRecent: (slug) => lookup.isRecent(slug),
	});
}

export function useReleaseMarks(): MarkLookup {
	return getContext<MarkLookup | undefined>(KEY) ?? NONE;
}
