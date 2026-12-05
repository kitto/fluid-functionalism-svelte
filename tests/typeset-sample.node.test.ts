// Ours: the prerendered copy of the Typography page's Markdown sample (src/lib/docs/typeset-sample.ts)
// draws the sample from a parsed tree, so the tree must give back the HTML it was read from.
import { describe, expect, it } from 'vitest';
import { markdownSample, parseSample, type SampleNode } from '../src/lib/docs/typeset-sample.js';

const VOID = new Set(['hr', 'br']);

function serialize(nodes: SampleNode[]): string {
	return nodes
		.map((node) => {
			if (typeof node === 'string') return node;
			const attrs = Object.entries(node.attrs)
				.map(([k, v]) => ` ${k}="${v}"`)
				.join('');
			if (VOID.has(node.tag)) return `<${node.tag}${attrs}>`;
			return `<${node.tag}${attrs}>${serialize(node.children)}</${node.tag}>`;
		})
		.join('');
}

describe('typeset sample', () => {
	it('parses back to the same HTML, with and without a site', () => {
		for (const site of ['', 'https://example.dev']) {
			const html = markdownSample(site);
			expect(serialize(parseSample(html))).toBe(html);
		}
	});

	it('refuses unbalanced markup', () => {
		expect(() => parseSample('<p><strong>x</p>')).toThrow('Unbalanced </p>');
		expect(() => parseSample('<p>x')).toThrow('Unclosed element');
	});
});
