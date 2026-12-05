// Ours: the site's domain. SITE (src/lib/docs/install-brief.ts) is written out wherever the
// address has to stand on its own: the Worker's Custom Domains, the skill and its upgrade script,
// registry.json's docs links, the README. Upstream names its domain the same way in each; this
// keeps our copies in step. Also the sitemap and robots.txt built on it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../src/lib/docs/install-brief.js';
import { collectRoutes, sitemap } from '../src/lib/site/sitemap.js';
import { robots } from '../src/lib/site/robots.js';
import { SITE as SKILL_SITE } from '../skills/fluid-functionalism-svelte/scripts/upgrade.mjs';

const read = (path: string) => readFileSync(path, 'utf8');
const host = new URL(SITE).host;

function walk(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});
}

describe('the site domain', () => {
	it('is an origin: https, no path, no trailing slash', () => {
		expect(new URL(SITE).origin).toBe(SITE);
		expect(SITE.startsWith('https://')).toBe(true);
	});

	it('is the Worker Custom Domain, with www beside it', () => {
		const wrangler = read('wrangler.jsonc');
		expect(wrangler).toContain(`{ "pattern": "${host}", "custom_domain": true }`);
		expect(wrangler).toContain(`{ "pattern": "www.${host}", "custom_domain": true }`);
		expect(wrangler).toMatch(/"workers_dev": true/);
	});

	it('is the one the skill, its scripts and the generators name', () => {
		expect(SKILL_SITE).toBe(SITE);
		for (const file of [
			'scripts/upstream/registry.py',
			'scripts/build-skill-craft.mjs',
			'scripts/generate-type-scale.mjs',
			'README.md',
		])
			expect(read(file).includes(SITE) ? file : `${file} lacks ${SITE}`).toBe(file);
	});

	it('leaves no `<site>` placeholder in the skill', () => {
		for (const file of walk('skills/fluid-functionalism-svelte'))
			expect(read(file).includes('<site>') ? `${file} has <site>` : file).toBe(file);
	});

	it("points registry.json's docs links at this site and this skill, not upstream's", () => {
		const registry = JSON.parse(read('registry.json')) as { items: { docs?: string }[] };
		const docs = registry.items.flatMap((i) => (i.docs ? [i.docs] : []));
		expect(docs.some((d) => d.includes(`${SITE}/docs/`))).toBe(true);
		for (const d of docs) {
			expect(d).not.toContain('fluidfunctionalism.com');
			expect(d).not.toContain('github.com/mickadesign');
		}
	});
});

describe('sitemap.xml', () => {
	const files = [
		'/src/routes/+page.svelte',
		'/src/routes/changelog/+page.svelte',
		'/src/routes/demo/+page.svelte',
		'/src/routes/docs/+page.svelte',
		'/src/routes/docs/button/+page.svelte',
		'/src/routes/probe/ask-user-questions/+page.svelte',
		'/src/routes/r/[slug]/+page.svelte',
		'/src/routes/(group)/x/+page.svelte',
	];

	it('finds every page route without a param or group', () => {
		expect(collectRoutes(files)).toEqual([
			'/',
			'/changelog',
			'/demo',
			'/docs',
			'/docs/button',
			'/probe/ask-user-questions',
		]);
	});

	it('lists the public pages on the site, without /demo or /probe', () => {
		const xml = sitemap(files, new Date('2026-12-05T00:00:00Z'));
		const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
		expect(locs).toEqual([`${SITE}/`, `${SITE}/changelog`, `${SITE}/docs`, `${SITE}/docs/button`]);
		expect(xml).toContain('<lastmod>2026-12-05T00:00:00.000Z</lastmod>');
		expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
	});
});

describe('robots.txt', () => {
	it('allows everyone but the training crawlers, and names the sitemap on the site', () => {
		const text = robots();
		expect(text.startsWith('User-Agent: *\nAllow: /\n')).toBe(true);
		expect(text).toContain('User-Agent: GPTBot\nDisallow: /\n');
		expect(text).toContain(`Host: ${SITE}\nSitemap: ${SITE}/sitemap.xml\n`);
	});
});
