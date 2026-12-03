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
//   The Svelte files must hold the same default, quotes aside, in a `$props()` destructuring
//   or a destructured first parameter.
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

/**
 * Whether a string sits in a cva config's `defaultVariants`, or is a `compoundVariants` entry's
 * selector value rather than its `class`/`className`.
 * @param {ts.Node[]} ancestors
 */
function isVariantSelector(ancestors) {
	// A `class`/`className` value can nest the string in an array or a conditional.
	let inClass = false;
	for (let i = ancestors.length - 1; i >= 0; i--) {
		const node = ancestors[i];
		if (ts.isCallExpression(node)) return false;
		if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name)) {
			const name = node.name.text;
			if (name === 'class' || name === 'className') inClass = true;
			if (name === 'defaultVariants') return true;
			if (name === 'compoundVariants') return !inClass;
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
	/** How many times upstream writes each class literal: one per place it styles. */
	/** @type {Map<string, number>} */
	const classes = new Map();
	/** How many `data-slot` attributes upstream gives each value: one per render branch. */
	/** @type {Map<string, number>} */
	const slots = new Map();
	/** @type {Set<string>} */
	const exports = new Set();
	/** The exports that are values, not only types: these must stay importable at runtime. */
	/** @type {Set<string>} */
	const valueExports = new Set();
	/** Names this file declares only as types, so `export { X }` of one exports no value. */
	const typeNames = new Set(
		file.statements
			.filter((n) => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n))
			.map((n) => /** @type {ts.InterfaceDeclaration} */ (n).name.text),
	);
	const addSlot = (/** @type {string} */ value) => slots.set(value, (slots.get(value) ?? 0) + 1);
	/** How many destructured parameters upstream gives each `name=value` default. */
	/** @type {Map<string, number>} */
	const defaults = new Map();
	let hasDefaultExport = false;
	/** Local names a module makes importable, by name or as its default. */
	const publicLocals = new Set();
	/** @type {{ owner: string; fact: string }[]} */
	const ownedDefaults = [];

	walk(file, (node, ancestors) => {
		// A template's static spans, `p-2` in `${shape.bg} p-2`, are class strings too: the whole
		// tokens of each, since a token touching a substitution (`size-${n}`) is only part of one.
		if (ts.isTemplateExpression(node) && isClassContext(ancestors)) {
			const chunks = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
			chunks.forEach((chunk, i) => {
				const tokens = chunk.split(/\s+/);
				if (i > 0) tokens.shift();
				if (i < chunks.length - 1) tokens.pop();
				const whole = tokens.filter(Boolean).join(' ');
				if (whole && whole.split(' ').every((token) => UTILITY.test(token))) {
					classes.set(whole, (classes.get(whole) ?? 0) + 1);
				}
			});
		}

		const text = literalText(node);
		if (text !== undefined) {
			const parent = ancestors[ancestors.length - 1];
			const isSlot = parent && ts.isJsxAttribute(parent) && parent.name.getText() === 'data-slot';
			if (isSlot) {
				addSlot(text);
			} else if (
				text.trim() !== '' &&
				(isClassContext(ancestors) || isTailwindValue(text, node, ancestors))
			) {
				// Object keys and variant names are not class strings, nor are cva's variant
				// selectors (`defaultVariants`, and a `compoundVariants` entry's keys but `class`).
				if (
					!(parent && ts.isPropertyAssignment(parent) && parent.name === node) &&
					!isVariantSelector(ancestors)
				) {
					classes.set(text, (classes.get(text) ?? 0) + 1);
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
			if (value !== undefined) addSlot(value);
		}

		if (ts.isExportAssignment(node) && !node.isExportEquals) {
			hasDefaultExport = true;
			if (ts.isIdentifier(node.expression)) publicLocals.add(node.expression.text);
		}
		if (ts.isExportDeclaration(node) && node.exportClause && ts.isNamedExports(node.exportClause)) {
			for (const element of node.exportClause.elements) {
				exports.add(element.name.text);
				const local = (element.propertyName ?? element.name).text;
				publicLocals.add(local);
				if (!node.isTypeOnly && !element.isTypeOnly && !typeNames.has(local)) {
					valueExports.add(element.name.text);
				}
			}
		}
		const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
		const exported = modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
		const exportedDefault =
			exported && modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
		if (exportedDefault) {
			hasDefaultExport = true;
			// `export default function Widget` exports `default`, not `Widget`.
			if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && node.name) {
				publicLocals.add(node.name.text);
			}
		} else if (exported) {
			if (
				(ts.isFunctionDeclaration(node) ||
					ts.isClassDeclaration(node) ||
					ts.isEnumDeclaration(node)) &&
				node.name
			) {
				exports.add(node.name.text);
				valueExports.add(node.name.text);
				publicLocals.add(node.name.text);
			} else if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) {
				exports.add(node.name.text);
			} else if (ts.isVariableStatement(node)) {
				for (const declaration of node.declarationList.declarations) {
					if (ts.isIdentifier(declaration.name)) {
						exports.add(declaration.name.text);
						valueExports.add(declaration.name.text);
						publicLocals.add(declaration.name.text);
					}
				}
			}
		}

		// `function X({ a = 1 })`, `const X = forwardRef(({ a = 1 }, ref) => …)` and the like:
		// any destructured first parameter whose function is a component (capitalized) or a hook.
		if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
			const fn = ancestors[ancestors.length - 1];
			if (!fn || !ts.isFunctionLike(fn) || fn.parameters[0] !== node) return;
			const owner = componentOrHookName(fn, ancestors);
			if (!owner) return;
			for (const element of node.name.elements) {
				if (!element.initializer || element.dotDotDotToken) continue;
				const value = defaultText(element.initializer);
				if (value === undefined) continue;
				const name = (element.propertyName ?? element.name).getText();
				ownedDefaults.push({ owner, fact: `${name}=${value}` });
			}
		}
	});

	// Only exported components and hooks: a private helper's defaults are the port's own business.
	for (const { owner, fact } of ownedDefaults) {
		if (publicLocals.has(owner)) defaults.set(fact, (defaults.get(fact) ?? 0) + 1);
	}

	return { classes, slots, exports, valueExports, defaults, hasDefaultExport };
}

/**
 * @param {ts.SignatureDeclaration} fn
 * @param {ts.Node[]} ancestors
 */
function componentOrHookName(fn, ancestors) {
	const named = (/** @type {string} */ name) =>
		/^[A-Z]/.test(name) || /^use[A-Z]/.test(name) ? name : undefined;
	if (ts.isFunctionDeclaration(fn) && fn.name) return named(fn.name.text);
	for (let i = ancestors.length - 2; i >= 0; i--) {
		const node = ancestors[i];
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
			return named(node.name.text);
		}
		if (ts.isSourceFile(node) || ts.isBlock(node)) return undefined;
	}
	return undefined;
}

/** @param {string} value */
function escape(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Source without its comments: `<!-- -->` in markup, block comments, and line comments (a `//`
 * after a colon or a quote is a URL, not a comment).
 * @param {string} source
 */
export function withoutComments(source) {
	return source
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

/**
 * The names a module's export text makes importable: declared exports, and the exported side
 * of each `export { a as b }` specifier (`b`), with `default` for a default export. Each maps to
 * whether it is a value (true) or only a type (false).
 * @param {string} text
 */
function exportedNames(text) {
	/** @type {Map<string, boolean>} */
	const names = new Map();
	const add = (/** @type {string} */ name, /** @type {boolean} */ value) =>
		names.set(name, value || names.get(name) === true);
	for (const m of text.matchAll(
		/export\s+(?:declare\s+)?((?:async\s+)?function\*?|const|let|var|class|interface|type|enum)\s+([\w$]+)/g,
	)) {
		add(m[2], m[1] !== 'interface' && m[1] !== 'type');
	}
	if (/export\s+default\b/.test(text)) add('default', true);
	for (const m of text.matchAll(/export\s+(type\s+)?\{([^}]*)\}/g)) {
		for (const spec of m[2].split(',')) {
			const typeOnly = Boolean(m[1]) || /^\s*type\s/.test(spec);
			const parts = spec
				.trim()
				.replace(/^type\s+/, '')
				.split(/\s+as\s+/);
			const name = parts.at(-1)?.trim();
			if (name) add(name, !typeOnly);
		}
	}
	return names;
}

/**
 * Whether `fn` is exported: `export function f()`, or `export const f = () => {}` (also wrapped,
 * as in `export const f = wrap(() => {})`). A private helper's defaults are not the port's API,
 * as upstream's side counts only exported components and hooks.
 * @param {ts.SignatureDeclaration} fn
 * @param {ts.Node[]} ancestors the nodes above `fn`, nearest last
 */
function isExportedFunction(fn, ancestors) {
	const exported = (/** @type {ts.Node} */ node) =>
		ts.canHaveModifiers(node) &&
		(ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
	// `const f = …; export { f }` (or `export { f as g }`) exports it from a later statement.
	const exportedLater = (/** @type {string | undefined} */ name) => {
		const file = fn.getSourceFile();
		return (
			name !== undefined &&
			file.statements.some(
				(st) =>
					ts.isExportDeclaration(st) &&
					!st.moduleSpecifier &&
					st.exportClause !== undefined &&
					ts.isNamedExports(st.exportClause) &&
					st.exportClause.elements.some((el) => (el.propertyName ?? el.name).text === name),
			)
		);
	};
	if (ts.isFunctionDeclaration(fn)) return exported(fn) || exportedLater(fn.name?.text);
	/** @type {string | undefined} */
	let name;
	for (let i = ancestors.length - 1; i >= 0; i--) {
		const node = ancestors[i];
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) name = node.name.text;
		if (ts.isVariableStatement(node)) return exported(node) || exportedLater(name);
		if (ts.isExportAssignment(node)) return true;
		if (ts.isBlock(node) || ts.isSourceFile(node) || ts.isClassLike(node)) return false;
	}
	return false;
}

/**
 * The `name=value` defaults the Svelte sources give in a `$props()` destructuring or a
 * destructured first parameter, counted the way `readUpstream` counts upstream's. A body's
 * assignments, locals and comments are not prop defaults.
 * @param {string[]} sources
 */
function portDefaults(sources) {
	/** @type {Map<string, number>} */
	const defaults = new Map();
	for (const source of sources) {
		const scripts = source.includes('<script')
			? [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
			: [source];
		for (const script of scripts) {
			const file = ts.createSourceFile(
				'port.ts',
				script,
				ts.ScriptTarget.Latest,
				true,
				ts.ScriptKind.TS,
			);
			walk(file, (node, ancestors) => {
				/** @type {ts.ObjectBindingPattern | undefined} */
				let pattern;
				if (
					ts.isVariableDeclaration(node) &&
					ts.isObjectBindingPattern(node.name) &&
					node.initializer &&
					ts.isCallExpression(node.initializer) &&
					node.initializer.expression.getText() === '$props'
				) {
					pattern = node.name;
				} else if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
					const fn = ancestors[ancestors.length - 1];
					if (
						fn &&
						ts.isFunctionLike(fn) &&
						fn.parameters[0] === node &&
						isExportedFunction(fn, ancestors.slice(0, -1))
					) {
						pattern = node.name;
					}
				}
				if (!pattern) return;
				for (const element of pattern.elements) {
					if (!element.initializer || element.dotDotDotToken) continue;
					let initializer = element.initializer;
					// `open = $bindable(false)` defaults `open` to `false`.
					if (
						ts.isCallExpression(initializer) &&
						initializer.expression.getText() === '$bindable' &&
						initializer.arguments[0]
					) {
						initializer = initializer.arguments[0];
					}
					const value = defaultText(initializer);
					if (value === undefined) continue;
					const fact = `${(element.propertyName ?? element.name).getText()}=${value}`;
					defaults.set(fact, (defaults.get(fact) ?? 0) + 1);
				}
			});
		}
	}
	return defaults;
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
	// Comments are left out, so a class or export named only in one doesn't count.
	const text = svelteSources.map(withoutComments).join('\n');
	const exportText = exportSources.map(withoutComments).join('\n');
	const missing = [];
	// A fact upstream writes more than once, or that the port keeps only some of, names its count,
	// so an allowance for one omission doesn't also cover losing the rest.
	const miss = (
		/** @type {string} */ key,
		/** @type {number} */ found,
		/** @type {number} */ count,
	) => {
		if (found >= count) return;
		missing.push(count === 1 && found === 0 ? key : `${key} (${found} of ${count})`);
	};

	// A class string counts only as a whole literal or a whole run of classes inside one: a quote,
	// brace, paren, comma or space on each side, so `h-9` is not found inside `h-9.5`.
	const edge = '[\\s\'"`{}(),]';
	for (const [value, count] of facts.classes) {
		const pattern = new RegExp(`(?:^|${edge})${escape(value)}(?=$|${edge})`, 'g');
		// Each place upstream writes it needs its own here, as with slots.
		miss(`class:${value}`, text.match(pattern)?.length ?? 0, count);
	}
	for (const [value, count] of facts.slots) {
		// A selector (`[data-slot="area"]`) names the slot without rendering it, so it doesn't count,
		// and nor does a longer attribute that ends in the name (`legacy-data-slot`).
		const pattern = new RegExp(
			`(?<![\\w$-]|\\[\\s*)data-slot['"]?\\s*[:=]\\s*\\{?\\s*['"\`]${escape(value)}['"\`]`,
			'g',
		);
		// Each render branch upstream that carries the slot needs its own here.
		miss(`slot:${value}`, text.match(pattern)?.length ?? 0, count);
	}
	const exported = exportedNames(exportText);
	for (const name of facts.exports) {
		if (!exported.has(name)) missing.push(`export:${name}`);
		else if (facts.valueExports.has(name) && !exported.get(name))
			missing.push(`export:${name} as a value`);
	}
	if (facts.hasDefaultExport && !exported.has('default')) missing.push('export:default');
	else if (facts.hasDefaultExport && !exported.get('default'))
		missing.push('export:default as a value');
	const defaults = portDefaults(svelteSources);
	for (const [entry, count] of facts.defaults) {
		// Each component upstream that defaults it needs its own default here.
		miss(`default:${entry}`, defaults.get(entry) ?? 0, count);
	}
	return missing;
}

/**
 * The index's text, plus the text of each file it re-exports with `export * from`.
 * @param {string[]} files
 * @param {string[]} sources
 * @param {number} index
 */
export function publicSources(files, sources, index) {
	const result = [sources[index]];
	// A commented-out `export * from` re-exports nothing.
	for (const [, target] of withoutComments(sources[index]).matchAll(
		/export\s*\*\s*from\s*['"]\.\/([^'"]+)['"]/g,
	)) {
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
