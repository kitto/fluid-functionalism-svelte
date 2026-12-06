// Ported from mickadesign/fluid-functionalism tests/tooltip-shortcut.test.mjs @ 033f95e7
/**
 * A one-line tooltip is the same height with a key cap or without. Tooltip's
 * `shortcut` prop is the one place that builds the label-and-cap row (it
 * trims the label again, since a flex row escapes the bubble's text-box
 * trim), so no Tooltip writes a <kbd> into `content` by hand.
 *
 * Svelte: `content` is a string or a snippet, so a hand-built cap sits either in the opening tag
 * or in a `{#snippet content()}` inside the Tooltip. Only the Base UI flavor is ported, so the
 * shortcut row is checked on its own rather than against the Radix one.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const DIRS = ['src', 'registry'];

function sourceFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return sourceFiles(path);
		return /\.(svelte|ts)$/.test(entry.name) ? [path] : [];
	});
}

/** The opening tag starting at `start`, braces and strings skipped. */
function openingTag(source: string, start: number) {
	let depth = 0;
	let quote: string | null = null;
	for (let i = start; i < source.length; i++) {
		const char = source[i];
		if (quote) {
			if (char === quote) quote = null;
		} else if (char === '"' || char === '`') quote = char;
		else if (char === '{') depth++;
		else if (char === '}') depth--;
		else if (char === '>' && depth === 0) return source.slice(start, i + 1);
	}
	return source.slice(start);
}

/** Svelte: the `{#snippet content()}` block right inside the Tooltip opening at `start`. */
function contentSnippet(source: string, start: number) {
	const end = source.indexOf('</Tooltip>', start);
	const body = source.slice(start, end === -1 ? undefined : end);
	const open = body.indexOf('{#snippet content(');
	if (open === -1) return '';
	return body.slice(open, body.indexOf('{/snippet}', open));
}

/** Lines of the Tooltips whose content holds a hand-placed cap: a
 *  <kbd>, or a <KeyCap>/<KeyCaps> without the shortcut row's trim.
 *  <TooltipShortcut> is the one sanctioned way to place caps by hand. */
const HAND_BUILT = /<kbd|<KeyCaps?[\s>/]/;
export function handBuiltCaps(source: string) {
	const lines: number[] = [];
	const tooltip = /<Tooltip[\s>]/g;
	for (let match; (match = tooltip.exec(source));) {
		const tag = openingTag(source, match.index);
		if (HAND_BUILT.test(tag) || HAND_BUILT.test(contentSnippet(source, match.index))) {
			lines.push(source.slice(0, match.index).split('\n').length);
		}
	}
	return lines;
}

describe('handBuiltCaps', () => {
	it('finds a <kbd> written into content', () => {
		const source = `
      <Tooltip content="Plain">{#snippet children(p)}<button {...p}></button>{/snippet}</Tooltip>
      <Tooltip>{#snippet content()}Close <kbd>Esc</kbd>{/snippet}{#snippet children(p)}<button {...p}></button>{/snippet}</Tooltip>
      <Tooltip content="Close" shortcut="Esc">{#snippet children(p)}<button {...p}><kbd>k</kbd></button>{/snippet}</Tooltip>`;
		expect(handBuiltCaps(source)).toEqual([3]);
	});

	it('finds a KeyCap or KeyCaps written into content, not TooltipShortcut', () => {
		const source = `
      <Tooltip>{#snippet content()}Close <KeyCap>Esc</KeyCap>{/snippet}</Tooltip>
      <Tooltip>{#snippet content()}New <KeyCaps keys="⇧⌘O" />{/snippet}</Tooltip>
      <Tooltip>{#snippet content()}Drag <TooltipShortcut children="[" />{/snippet}</Tooltip>`;
		expect(handBuiltCaps(source)).toEqual([2, 3]);
	});
});

describe('tooltip key caps go through `shortcut`', () => {
	const found = DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir))).flatMap((path) =>
		handBuiltCaps(readFileSync(path, 'utf-8')).map((line) => `${relative(ROOT, path)}:${line}`),
	);

	it('no Tooltip holds a hand-built <kbd>', () => {
		expect(found).toEqual([]);
	});
});

describe('shortcut row', () => {
	it('trims the label and keeps the caps out of the row height', () => {
		const shortcut = readFileSync(
			join(ROOT, 'registry/base/tooltip/tooltip-shortcut.svelte'),
			'utf-8',
		);
		const tooltip = readFileSync(join(ROOT, 'registry/base/tooltip/tooltip.svelte'), 'utf-8');
		expect(shortcut).toContain('-my-[5px]');
		expect(tooltip).toContain('<span class="[text-box:trim-both_cap_alphabetic]">');
	});
});
