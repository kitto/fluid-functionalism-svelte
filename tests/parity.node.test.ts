// Ours: the parity check (scripts/parity.mjs) and faults planted to prove it catches each kind
// of difference. The full check against an upstream checkout runs in CI's parity job.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compare, publicSources, readUpstream } from '../scripts/parity.mjs';

const ROOT = join(import.meta.dirname, '..');
const button = readFileSync(join(ROOT, 'registry/base/button/button.svelte'), 'utf8');
const buttonTs = readFileSync(join(ROOT, 'registry/base/button/button.ts'), 'utf8');
const buttonIndex = readFileSync(join(ROOT, 'registry/base/button/index.ts'), 'utf8');

// Facts copied from upstream's registry/base/button.tsx at the pinned sha.
const upstream = `
import { cn } from "@/lib/utils";
function Button({ loading = false, ...props }: ButtonProps) {
	return (
		<button>
			<span className="relative inline-flex items-center justify-center gap-[inherit]">
				<span className="[text-box:trim-both_cap_alphabetic]">{props.children}</span>
			</span>
		</button>
	);
}
export { Button, buttonVariants };
export type { ButtonProps, ButtonSize };
`;

const port = [button, buttonTs, buttonIndex];

function plant(from: string, to: string) {
	expect(button).toContain(from);
	return [button.replace(from, to), buttonTs, buttonIndex];
}

describe('parity check', () => {
	it('reads class strings, slots, exports and defaults from upstream', () => {
		const facts = readUpstream(upstream);
		expect([...facts.classes.keys()]).toEqual([
			'relative inline-flex items-center justify-center gap-[inherit]',
			'[text-box:trim-both_cap_alphabetic]',
		]);
		expect([...facts.slots]).toEqual([]);
		expect([...facts.exports].sort()).toEqual([
			'Button',
			'ButtonProps',
			'ButtonSize',
			'buttonVariants',
		]);
		expect([...facts.defaults.keys()]).toEqual(['loading=false']);
	});

	it('finds no difference in the ported button', () => {
		expect(compare(upstream, port)).toEqual([]);
	});

	it('catches a changed class string', () => {
		const planted = plant(
			'relative inline-flex items-center justify-center gap-[inherit]',
			'relative inline-flex items-center justify-center gap-2',
		);
		expect(compare(upstream, planted)).toEqual([
			'class:relative inline-flex items-center justify-center gap-[inherit]',
		]);
	});

	it('catches a renamed data-slot', () => {
		const scrollArea = readFileSync(
			join(ROOT, 'registry/base/scroll-area/scroll-area.svelte'),
			'utf8',
		);
		// From upstream's registry/base/scroll-area.tsx.
		const upstreamScrollArea = `function ScrollArea() { return <div data-slot="scroll-area-viewport" />; }`;
		expect(compare(upstreamScrollArea, [scrollArea])).toEqual([]);
		const planted = scrollArea.replaceAll(
			'data-slot="scroll-area-viewport"',
			'data-slot="viewport"',
		);
		expect(compare(upstreamScrollArea, [planted])).toEqual(['slot:scroll-area-viewport']);
	});

	it('catches a missing export', () => {
		const planted = buttonIndex.replace(/\bbuttonVariants\b/g, 'variants');
		expect(compare(upstream, port, 'button.tsx', [buttonIndex])).toEqual([]);
		expect(compare(upstream, port, 'button.tsx', [planted])).toEqual(['export:buttonVariants']);
	});

	it('catches a changed lookup-table class', () => {
		const sizeContext = readFileSync(
			join(ROOT, 'registry/default/lib/size-context/size-context.ts'),
			'utf8',
		);
		// From upstream's registry/default/lib/size-context.tsx.
		const upstreamSizes = `const sizeMap = { default: { variant: "default", control: "h-9", segmentPad: "p-1" } };`;
		expect(compare(upstreamSizes, [sizeContext])).toEqual([]);
		const planted = sizeContext.replace(`control: 'h-9'`, `control: 'h-10'`);
		expect(compare(upstreamSizes, [planted])).toEqual(['class:h-9']);
	});

	it('catches a changed default', () => {
		const planted = plant('loading = false', 'loading = true');
		expect(compare(upstream, planted)).toEqual(['default:loading=false']);
	});

	// Synthetic sources for the rules a substring search would miss.
	const tsx = `
export function A({ side = 6, open = false }) { return <div className={cn("h-9 px-4", "flex")} />; }
export function B({ open = false }) { return <div className="h-9" />; }
export { splitKeys as split };
export default A;`;
	const svelte = `<script>let { side = 6, open = false } = $props();</script><div class={cn('h-9 px-4', 'flex')}></div>
<script>let { open = false } = $props();</script><div class="h-9"></div>`;
	const index = `export { default as A } from './a.svelte'; export { default as B } from './b.svelte'; export { splitKeys as split }; export default A;`;

	it('keeps the synthetic port clean', () => {
		expect(compare(tsx, [svelte], 'a.tsx', [index])).toEqual([]);
	});

	it('catches a class string that grew', () => {
		const planted = svelte.replace(`'h-9 px-4'`, `'h-9 px-45'`);
		expect(compare(tsx, [planted], 'a.tsx', [index])).toEqual(['class:h-9 px-4']);
	});

	it('catches a number default that changed past its digits', () => {
		const planted = svelte.replace('side = 6', 'side = 60');
		expect(compare(tsx, [planted], 'a.tsx', [index])).toEqual(['default:side=6']);
	});

	it('catches a default dropped from one of two components', () => {
		const planted = svelte.replace(
			'<script>let { open = false } = $props();</script><div class="h-9">',
			'<div class="h-9">',
		);
		expect(compare(tsx, [planted], 'a.tsx', [index])).toEqual(['default:open=false (1 of 2)']);
	});

	it('reads the exported side of an aliased export', () => {
		const planted = index.replace('splitKeys as split', 'split as splitKeys');
		expect(compare(tsx, [svelte], 'a.tsx', [planted])).toEqual(['export:split']);
	});

	it('catches a dropped default export', () => {
		const planted = index.replace(' export default A;', '');
		expect(compare(tsx, [svelte], 'a.tsx', [planted])).toEqual(['export:default']);
	});

	it('catches a default export that became type-only', () => {
		const planted = index.replace(' export default A;', ' export { type Props as default };');
		expect(compare(tsx, [svelte], 'a.tsx', [planted])).toEqual(['export:default as a value']);
	});

	it('catches a value export that became type-only', () => {
		const planted = index.replace(
			'export { splitKeys as split }',
			'export type { splitKeys as split }',
		);
		expect(compare(tsx, [svelte], 'a.tsx', [planted])).toEqual(['export:split as a value']);
	});

	it('only counts defaults in the props, not a matching assignment in the body', () => {
		const planted =
			svelte.replace('side = 6, open', 'side = 60, open') +
			'<script>function reset() { side = 6; }</script>';
		expect(compare(tsx, [planted], 'a.tsx', [index])).toEqual(['default:side=6']);
	});

	it('reads a default through $bindable', () => {
		const bound = svelte.replace('side = 6, open = false', 'side = 6, open = $bindable(false)');
		expect(compare(tsx, [bound], 'a.tsx', [index])).toEqual([]);
	});

	it('does not count a selector that names a slot as the slot', () => {
		const upstream = `function S() { return <div data-slot="area" />; }`;
		const port = `<script>const area = () => node.querySelector('[data-slot="area"]');</script><div data-slot="area"></div>`;
		expect(compare(upstream, [port])).toEqual([]);
		const planted = port.replace('<div data-slot="area">', '<div>');
		expect(compare(upstream, [planted])).toEqual(['slot:area']);
	});

	it('does not follow a commented-out star re-export', () => {
		const files = ['lib/size/index.ts', 'lib/size/size-context.ts'];
		const sources = ["export * from './size-context.js';", 'export function useSize() {}'];
		expect(publicSources(files, sources, 0)).toEqual(sources);
		const planted = ["// export * from './size-context.js';", sources[1]];
		expect(publicSources(files, planted, 0)).toEqual([planted[0]]);
	});

	it('does not count a longer attribute that ends in data-slot', () => {
		const upstream = `function S() { return <div data-slot="area" />; }`;
		const port = `<div data-slot="area"></div>`;
		expect(compare(upstream, [port])).toEqual([]);
		const planted = port.replace('data-slot="area"', 'legacy-data-slot="area"');
		expect(compare(upstream, [planted])).toEqual(['slot:area']);
	});

	it('catches a slot renamed in one of two render branches', () => {
		const upstreamBranches = `function S({ touch }) { return touch ? <div data-slot="area" /> : <span data-slot="area" />; }`;
		const port = `{#if touch}<div data-slot="area"></div>{:else}<span data-slot="area"></span>{/if}`;
		expect(compare(upstreamBranches, [port])).toEqual([]);
		const planted = port.replace('<span data-slot="area">', '<span data-slot="viewport">');
		expect(compare(upstreamBranches, [planted])).toEqual(['slot:area (1 of 2)']);
	});

	it('catches a class written in one of the two places upstream writes it', () => {
		const upstreamTwice = `function T({ on }) { return <><i className={cn("size-4", on ? "text-foreground" : "text-muted-foreground")} /><span className={cn("truncate", on ? "text-foreground" : "text-muted-foreground")} /></>; }`;
		const both = `<i class={cn('size-4', on ? 'text-foreground' : 'text-muted-foreground')}></i><span class={cn('truncate', on ? 'text-foreground' : 'text-muted-foreground')}></span>`;
		expect(compare(upstreamTwice, [both])).toEqual([]);
		const once = both.replace(
			"cn('truncate', on ? 'text-foreground' : 'text-muted-foreground')",
			"cn('truncate')",
		);
		expect(compare(upstreamTwice, [once])).toEqual([
			'class:text-foreground (1 of 2)',
			'class:text-muted-foreground (1 of 2)',
		]);
		// An allowance for losing one place doesn't cover losing both.
		const none = once.replace(
			"cn('size-4', on ? 'text-foreground' : 'text-muted-foreground')",
			"cn('size-4')",
		);
		expect(compare(upstreamTwice, [none])).toEqual([
			'class:text-foreground (0 of 2)',
			'class:text-muted-foreground (0 of 2)',
		]);
	});

	it("reads a template's whole static tokens as class strings", () => {
		const source =
			'export function A({ s }) { return <div className={`p-2 gap-1 ${s.bg} rounded-md size-${s.n}`} />; }';
		expect([...readUpstream(source).classes.keys()]).toEqual(['p-2 gap-1', 'rounded-md']);
		expect(
			compare(source, [
				'<div class={cn("p-2 gap-1", s.bg, "rounded-md")}></div>\nexport function A() {}',
			]),
		).toEqual([]);
		expect(
			compare(source, [
				'<div class={cn("p-2", s.bg, "rounded-md")}></div>\nexport function A() {}',
			]),
		).toEqual(['class:p-2 gap-1']);
	});

	it("doesn't count a class or an export that only a comment names", () => {
		const source = 'export const A = () => <div className="p-0" />;';
		expect(compare(source, ['<!-- class="p-0" --><div></div>\n// export const A'])).toEqual([
			'class:p-0',
			'export:A',
		]);
		expect(
			compare(source, ['<a href="https://x.dev" class="p-0">a</a>\nexport const A = 1;']),
		).toEqual([]);
	});

	it('reads `export default function Widget` as the default export only', () => {
		const source = 'export default function Widget() { return <div />; }';
		expect(compare(source, ['<div></div>\n<script>export default 1;</script>'])).toEqual([]);
		expect(compare(source, ['<div></div>'])).toEqual(['export:default']);
	});

	it("leaves a private helper's defaults to the port", () => {
		const source = [
			'function Icon({ size = 16 }) { return <svg />; }',
			'export function Badge({ tone = "neutral" }) { return <Icon />; }',
		].join('\n');
		const port = '<script>let { tone = "neutral" } = $props();</script>\nexport function Badge';
		expect(compare(source, [port])).toEqual([]);
		expect(compare(source, [port.replace('"neutral"', '"loud"')])).toEqual([
			'default:tone="neutral"',
		]);
	});

	it("doesn't count a private helper's default in the port toward an exported one", () => {
		const source = 'export function useThing({ side = 6 }) { return side; }';
		const port = [
			'function helper({ side = 6 }) { return side; }',
			'export function useThing({ side = 60 }) { return helper({ side }); }',
		].join('\n');
		expect(compare(source, [port])).toEqual(['default:side=6']);
		expect(compare(source, [port.replace('side = 60', 'side = 6')])).toEqual([]);
	});

	it("reads cva's variant selectors as names, not class strings", () => {
		const facts = readUpstream(`
import { cva } from "class-variance-authority";
const badgeVariants = cva("inline-flex", {
	variants: { variant: { ghost: "bg-transparent", solid: "bg-foreground" } },
	compoundVariants: [{ variant: "ghost", className: "px-0" }],
	defaultVariants: { variant: "solid" },
});
export { badgeVariants };
`);
		expect([...facts.classes.keys()].sort()).toEqual([
			'bg-foreground',
			'bg-transparent',
			'inline-flex',
			'px-0',
		]);
	});

	it("reads a compound variant's class nested in an array or a conditional as a class", () => {
		const facts = readUpstream(`
import { cva } from "class-variance-authority";
const v = cva("", {
	variants: { variant: { ghost: "", solid: "" } },
	compoundVariants: [
		{ variant: "ghost", class: ["px-0", wide ? "w-full" : "w-auto"] },
	],
});
export { v };
`);
		expect([...facts.classes.keys()].sort()).toEqual(['px-0', 'w-auto', 'w-full']);
	});

	it('counts the defaults of a function exported by a later specifier', () => {
		const source = 'export function useThing({ side = 6 }) { return side; }';
		const port = 'const useThing = ({ side = 6 }) => side;\nexport { useThing };';
		expect(compare(source, [port])).toEqual([]);
		const renamed = 'function inner({ side = 6 }) { return side; }\nexport { inner as useThing };';
		expect(compare(source, [renamed])).toEqual([]);
	});
});
