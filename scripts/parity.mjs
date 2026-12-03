// Parity check: every ported unit keeps upstream's class strings, data-slot values, exported
// names and destructured prop defaults.
//
//   UPSTREAM_DIR=../fluid-functionalism node scripts/parity.mjs [upstream-path ...]
//
// For each `ported` entry in .upstream/map.json, the upstream file is parsed with TypeScript and
// these are read from it:
//
// - class strings: string literals inside a `className` attribute, or inside a call to `cn`,
//   `cva`, `clsx` or `twMerge`, the values of variables whose name ends in `Class`, `Classes` or
//   `ClassName`, and lookup-table values that read as Tailwind utilities (`control: "h-9"`).
//   Each must appear byte for byte in the Svelte files.
// - data-slot values: each must appear as a `data-slot` value in the Svelte files.
// - exported names: each must be exported from the port's index.ts, or from its one file.
// - prop defaults: `name = <literal>` in a destructured parameter of an exported component.
//   The Svelte files must hold the same default, quotes aside.
//
// A difference that is intended goes in .upstream/parity.json under the upstream path, keyed
// `<kind>:<value>`, with the reason as the value. The reason should match a DIVERGENCES.md line.
// Exits 1 when any unit has an unexplained difference, or when an allowance is no longer needed.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const CLASS_CALLS = new Set(['cn', 'cva', 'clsx', 'twMerge']);
const CLASS_NAME = /(Class|Classes|ClassName)$/;

/**
 * @param {ts.Node} node
 * @param {(node: ts.Node, ancestors: ts.Node[]) => void} visit
 * @param {ts.Node[]} ancestors
 */
function walk(node, visit, ancestors = []) {
	visit(node, ancestors);
	ancestors.push(node);
	ts.forEachChild(node, (child) => walk(child, visit, ancestors));
	ancestors.pop();
}

/** @param {ts.Node[]} ancestors */
function isClassContext(ancestors) {
	for (let i = ancestors.length - 1; i >= 0; i--) {
		const node = ancestors[i];
		if (ts.isJsxAttribute(node)) {
			return node.name.getText() === 'className';
		}
		if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
			if (CLASS_CALLS.has(node.expression.text)) {
				return true;
			}
		}
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
			return CLASS_NAME.test(node.name.text);
		}
		if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name)) {
			if (node.name.text === 'className' || CLASS_NAME.test(node.name.text)) {
				return true;
			}
		}
	}
	return false;
}

// A token such as `h-9`, `hover:bg-surface-1`, `[&_svg]:size-4` or `-mt-px`.
const UTILITY = /^!?-?(?:[a-z0-9@*&[\]_.:/()%#,'"=>~+-]+)$/;

/**
 * A string outside a class context that still reads as Tailwind utilities: a lookup table value.
 * @param {string} text
 * @param {ts.Node} node
 * @param {ts.Node[]} ancestors
 */
function isTailwindValue(text, node, ancestors) {
	const parent = ancestors[ancestors.length - 1];
	if (!parent) return false;
	const valuePosition =
		(ts.isPropertyAssignment(parent) && parent.initializer === node) ||
		(ts.isVariableDeclaration(parent) && parent.initializer === node) ||
		ts.isArrayLiteralExpression(parent) ||
		ts.isReturnStatement(parent) ||
		ts.isConditionalExpression(parent);
	if (!valuePosition) return false;
	const tokens = text.trim().split(/\s+/);
	return (
		tokens.every((token) => UTILITY.test(token)) &&
		tokens.some((token) => /^!?-?[a-z]+(?:-[a-z0-9[\]().%/_]+)+$|:/.test(token))
	);
}

/** @param {ts.Node} node */
function literalText(node) {
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
		return node.text;
	}
	return undefined;
}

/** @param {ts.Node} node */
function defaultText(node) {
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
		return JSON.stringify(node.text);
	}
	if (ts.isNumericLiteral(node)) {
		return node.text;
	}
	if (node.kind === ts.SyntaxKind.TrueKeyword) return 'true';
	if (node.kind === ts.SyntaxKind.FalseKeyword) return 'false';
	if (node.kind === ts.SyntaxKind.NullKeyword) return 'null';
	if (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) {
		return node.getText();
	}
	return undefined;
}

/**
 * Reads the parity facts from an upstream source file.
 * @param {string} source
 * @param {string} [fileName]
 */
export function readUpstream(source, fileName = 'upstream.tsx') {
	const file = ts.createSourceFile(
		fileName,
		source,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TSX,
	);
	/** @type {Set<string>} */
	const classes = new Set();
	/** @type {Set<string>} */
	const slots = new Set();
	/** @type {Set<string>} */
	const exports = new Set();
	/** How many destructured parameters upstream gives each `name=value` default. */
	/** @type {Map<string, number>} */
	const defaults = new Map();
	let hasDefaultExport = false;

	walk(file, (node, ancestors) => {
		const text = literalText(node);
		if (text !== undefined) {
			const parent = ancestors[ancestors.length - 1];
			const isSlot = parent && ts.isJsxAttribute(parent) && parent.name.getText() === 'data-slot';
			if (isSlot) {
				slots.add(text);
			} else if (
				text.trim() !== '' &&
				(isClassContext(ancestors) || isTailwindValue(text, node, ancestors))
			) {
				// Object keys and variant names are not class strings.
				if (!(parent && ts.isPropertyAssignment(parent) && parent.name === node)) {
					classes.add(text);
				}
			}
		}

		if (
			ts.isJsxAttribute(node) &&
			node.name.getText() === 'data-slot' &&
			node.initializer &&
			ts.isJsxExpression(node.initializer) &&
			node.initializer.expression
		) {
			const value = literalText(node.initializer.expression);
			if (value !== undefined) slots.add(value);
		}

		if (ts.isExportAssignment(node) && !node.isExportEquals) hasDefaultExport = true;
		if (ts.isExportDeclaration(node) && node.exportClause && ts.isNamedExports(node.exportClause)) {
			for (const element of node.exportClause.elements) {
				exports.add(element.name.text);
			}
		}
		const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
		const exported = modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
		if (exported && modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
			hasDefaultExport = true;
		}
		if (exported) {
			if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && node.name) {
				exports.add(node.name.text);
			} else if (
				ts.isInterfaceDeclaration(node) ||
				ts.isTypeAliasDeclaration(node) ||
				ts.isEnumDeclaration(node)
			) {
				exports.add(node.name.text);
			} else if (ts.isVariableStatement(node)) {
				for (const declaration of node.declarationList.declarations) {
					if (ts.isIdentifier(declaration.name)) exports.add(declaration.name.text);
				}
			}
		}

		// `function X({ a = 1 })`, `const X = forwardRef(({ a = 1 }, ref) => …)` and the like:
		// any destructured first parameter whose function is a component (capitalized) or a hook.
		if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
			const fn = ancestors[ancestors.length - 1];
			if (!fn || !ts.isFunctionLike(fn) || fn.parameters[0] !== node) return;
			if (!isComponentOrHook(fn, ancestors)) return;
			for (const element of node.name.elements) {
				if (!element.initializer || element.dotDotDotToken) continue;
				const value = defaultText(element.initializer);
				if (value === undefined) continue;
				const name = (element.propertyName ?? element.name).getText();
				const fact = `${name}=${value}`;
				defaults.set(fact, (defaults.get(fact) ?? 0) + 1);
			}
		}
	});

	return { classes, slots, exports, defaults, hasDefaultExport };
}

/**
 * @param {ts.SignatureDeclaration} fn
 * @param {ts.Node[]} ancestors
 */
function isComponentOrHook(fn, ancestors) {
	const named = (/** @type {string} */ name) => /^[A-Z]/.test(name) || /^use[A-Z]/.test(name);
	if (ts.isFunctionDeclaration(fn) && fn.name) return named(fn.name.text);
	for (let i = ancestors.length - 2; i >= 0; i--) {
		const node = ancestors[i];
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
			return named(node.name.text);
		}
		if (ts.isSourceFile(node) || ts.isBlock(node)) return false;
	}
	return false;
}

/** @param {string} value */
function escape(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The names a module's export text makes importable: declared exports, and the exported side
 * of each `export { a as b }` specifier (`b`), with `default` for a default export.
 * @param {string} text
 */
function exportedNames(text) {
	const names = new Set();
	for (const m of text.matchAll(
		/export\s+(?:declare\s+)?(?:(?:async\s+)?function\*?|const|let|var|class|interface|type|enum)\s+([\w$]+)/g,
	)) {
		names.add(m[1]);
	}
	if (/export\s+default\b/.test(text)) names.add('default');
	for (const m of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
		for (const spec of m[1].split(',')) {
			const parts = spec
				.trim()
				.replace(/^type\s+/, '')
				.split(/\s+as\s+/);
			const name = parts.at(-1)?.trim();
			if (name) names.add(name);
		}
	}
	return names;
}

/**
 * Lists the upstream facts the Svelte sources do not keep.
 * @param {string} upstreamSource
 * @param {string[]} svelteSources
 * @param {string} [fileName]
 * @param {string[]} [exportSources]
 * @returns {string[]}
 */
export function compare(upstreamSource, svelteSources, fileName, exportSources = svelteSources) {
	const facts = readUpstream(upstreamSource, fileName);
	const text = svelteSources.join('\n');
	const exportText = exportSources.join('\n');
	const missing = [];

	// A class string counts only as a whole literal or a whole run of classes inside one: a quote,
	// brace, paren, comma or space on each side, so `h-9` is not found inside `h-9.5`.
	const edge = '[\\s\'"`{}(),]';
	for (const value of facts.classes) {
		const pattern = new RegExp(`(?:^|${edge})${escape(value)}(?=$|${edge})`);
		if (!pattern.test(text)) missing.push(`class:${value}`);
	}
	for (const value of facts.slots) {
		const pattern = new RegExp(`data-slot['"]?\\s*[:=]\\s*\\{?\\s*['"\`]${escape(value)}['"\`]`);
		if (!pattern.test(text)) missing.push(`slot:${value}`);
	}
	const exported = exportedNames(exportText);
	for (const name of facts.exports) {
		if (!exported.has(name)) missing.push(`export:${name}`);
	}
	if (facts.hasDefaultExport && !exported.has('default')) missing.push('export:default');
	for (const [entry, count] of facts.defaults) {
		const [name, value] = [entry.slice(0, entry.indexOf('=')), entry.slice(entry.indexOf('=') + 1)];
		const quoted = value.startsWith('"')
			? `['"\`]${escape(JSON.parse(value))}['"\`]`
			: escape(value);
		// A number has to end where upstream's does, so `6` is not found in `60` or `6.5`.
		const end = value.startsWith('"') ? '' : '(?![\\w.])';
		const pattern = new RegExp(
			`\\b${escape(name)}(?:\\s*:\\s*\\w+)?\\s*=\\s*(?:\\$bindable\\()?${quoted}${end}`,
			'g',
		);
		// Each component upstream that defaults it needs its own default here.
		if ((text.match(pattern)?.length ?? 0) < count) missing.push(`default:${entry}`);
	}
	return missing;
}

/**
 * The index's text, plus the text of each file it re-exports with `export * from`.
 * @param {string[]} files
 * @param {string[]} sources
 * @param {number} index
 */
function publicSources(files, sources, index) {
	const result = [sources[index]];
	for (const [, target] of sources[index].matchAll(/export\s*\*\s*from\s*['"]\.\/([^'"]+)['"]/g)) {
		const stem = target.replace(/\.js$/, '');
		const found = files.findIndex(
			(file) => /^(.*)\.(ts|svelte\.ts)$/.exec(path.basename(file))?.[1] === stem,
		);
		if (found !== -1) result.push(sources[found]);
	}
	return result;
}

function main() {
	const upstreamDir = process.env.UPSTREAM_DIR;
	if (!upstreamDir || !fs.existsSync(upstreamDir)) {
		console.error('parity: set UPSTREAM_DIR to an upstream checkout at .upstream/state.json sha');
		process.exit(2);
	}
	const map = JSON.parse(fs.readFileSync(path.join(ROOT, '.upstream/map.json'), 'utf8')).files;
	const allowPath = path.join(ROOT, '.upstream/parity.json');
	const allow = fs.existsSync(allowPath) ? JSON.parse(fs.readFileSync(allowPath, 'utf8')) : {};
	const only = process.argv.slice(2);

	let failures = 0;
	let units = 0;
	for (const [upstream, entry] of Object.entries(map)) {
		if (entry.status !== 'ported' || !/\.tsx?$/.test(upstream)) continue;
		if (only.length && !only.includes(upstream)) continue;
		units++;
		const source = fs.readFileSync(path.join(upstreamDir, upstream), 'utf8');
		const svelte = entry.svelte.map((/** @type {string} */ file) =>
			fs.readFileSync(path.join(ROOT, file), 'utf8'),
		);
		const allowed = allow[upstream] ?? {};
		// A folder port's public names are what its index.ts exports.
		const index = entry.svelte.findIndex((/** @type {string} */ file) =>
			file.endsWith('/index.ts'),
		);
		const missing = compare(
			source,
			svelte,
			upstream,
			index === -1 ? svelte : publicSources(entry.svelte, svelte, index),
		);
		const unexplained = missing.filter((key) => !(key in allowed));
		const stale = Object.keys(allowed).filter(
			(key) => key !== '$comment' && !missing.includes(key),
		);
		if (unexplained.length || stale.length) {
			failures++;
			console.log(`\n${upstream}`);
			for (const key of unexplained) console.log(`  missing  ${key}`);
			for (const key of stale) console.log(`  stale allowance  ${key}`);
		}
	}
	console.log(`\nparity: ${units} units, ${failures} with differences`);
	process.exit(failures ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main();
}
