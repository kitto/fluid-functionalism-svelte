// Ported from mickadesign/fluid-functionalism tests/skill-craft.test.mjs @ 033f95e7
// Svelte: PROMPT_ENTRIES is imported rather than matched with a regex, the docs pages are the
// site's PORTED_DOCS, and the drift check compares with buildCraft's output directly.
//
// Guards the craft pipeline: every doc page carries a PROMPT_ENTRIES entry
// with a real craft section, and the skill's generated craft reference
// matches a fresh run of the generator.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROMPT_ENTRIES } from '../src/lib/docs/prompt-entries.js';
import { PORTED_DOCS } from '../src/lib/docs/nav.js';
import { SECTIONS, buildCraft } from '../scripts/build-skill-craft.mjs';

const SKILL = 'skills/fluid-functionalism-svelte';
const catalogSrc = readFileSync(`${SKILL}/references/components.md`, 'utf8');
const craftSrc = readFileSync(`${SKILL}/references/craft.md`, 'utf8');

// The skill page documents the skill itself, not a registry item, so it has
// no craft to ship.
const NOT_REGISTRY = new Set(['skill']);
const docSlugs = [...PORTED_DOCS].filter((slug) => !NOT_REGISTRY.has(slug)).sort();

describe('prompt entries cover the docs', () => {
	it.each(docSlugs)('doc page %s has a PROMPT_ENTRIES entry with craft', (slug) => {
		const entry = PROMPT_ENTRIES[slug];
		expect(
			entry,
			`add a ${slug} entry (usage, props, craft) to src/lib/docs/prompt-entries.ts`,
		).toBeTruthy();
		expect(
			entry.craft.length,
			`${slug} needs at least 4 craft bullets (one decision per bullet)`,
		).toBeGreaterThanOrEqual(4);
	});
});

describe('the craft reference covers every component', () => {
	const listed = SECTIONS.map(([slug]) => slug);

	it.each(docSlugs)('doc page %s has a section in build-skill-craft.mjs', (slug) => {
		expect(
			listed,
			`add ['${slug}', '<DisplayName>'] to SYSTEMS, COMPONENTS or BLOCKS in scripts/build-skill-craft.mjs`,
		).toContain(slug);
	});

	it.each(listed)('section %s has a craft entry to render', (slug) => {
		expect(
			PROMPT_ENTRIES[slug]?.craft?.length,
			`scripts/build-skill-craft.mjs lists "${slug}", but prompt-entries.ts has no craft for it`,
		).toBeGreaterThan(0);
	});

	const catalogRows = catalogSrc.split('\n').filter((line) => line.startsWith('| ['));

	it.each(catalogRows)('catalog row links to a generated craft section: %s', (row) => {
		const target = /\]\(craft\.md#([^)]+)\)/.exec(row)?.[1];
		expect(target, `catalog row has no craft link: ${row}`).toBeTruthy();
		expect(
			listed,
			`catalog row links to craft.md#${target}, but there is no such section`,
		).toContain(target);
	});

	it.each(listed)('section %s has a portable explicit anchor', (slug) => {
		expect(craftSrc).toContain(`<a id="${slug}"></a>`);
	});

	it('does not emit unsupported Pandoc-style heading attributes', () => {
		expect(craftSrc).not.toMatch(/\{#[a-z0-9-]+\}/);
	});
});

describe("the skill's craft reference", () => {
	it('matches a fresh run of scripts/build-skill-craft.mjs', () => {
		expect(
			craftSrc,
			`${SKILL}/references/craft.md is stale: run \`node scripts/build-skill-craft.mjs\` and commit it`,
		).toBe(buildCraft(PROMPT_ENTRIES));
	});

	it('speaks for this port: no Radix flavor, no React-only names', () => {
		expect(craftSrc).not.toMatch(/\bRadix\b|\basChild\b|className\b(?!:)|\bReactNode\b|framer/);
	});
});
