#!/usr/bin/env node
// Puts the primitives package, @mattpilott/base-ui-svelte, at .primitives/ so `pnpm install` can take
// it as a `file:` dependency. It is not on npm yet. Once it is, package.json pins a published
// version and this script goes away.
//
//   node scripts/primitives.mjs                  clone kitto/base-ui-svelte at the pinned ref and build it
//   PRIMITIVES_DIR=../base-ui-svelte node scripts/primitives.mjs
//                                                build a local checkout and link .primitives to it
//
// The ref lives in .upstream/primitives.json. primitives-bump.yml moves it.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const { repository, ref } = JSON.parse(readFileSync('.upstream/primitives.json', 'utf8'));
const target = resolve('.primitives');
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });

const local = process.env.PRIMITIVES_DIR && resolve(process.env.PRIMITIVES_DIR);
if (local) {
	if (existsSync(target) || isLink(target)) rmSync(target, { recursive: true, force: true });
	symlinkSync(local, target, 'dir');
	console.log(`.primitives -> ${local} (local checkout, pinned ref ${ref} not enforced)`);
} else {
	if (!existsSync(resolve(target, '.git'))) {
		rmSync(target, { recursive: true, force: true });
		run('git', ['init', '-q', target]);
		run('git', ['remote', 'add', 'origin', `https://github.com/${repository}.git`], target);
	}
	run('git', ['fetch', '-q', '--depth', '1', 'origin', ref], target);
	run('git', ['checkout', '-q', '--force', 'FETCH_HEAD'], target);
	console.log(`.primitives at ${repository}@${ref}`);
}

run('pnpm', ['install', '--frozen-lockfile', '--ignore-workspace'], target);
run('pnpm', ['build'], target);

function isLink(path) {
	try {
		return lstatSync(path).isSymbolicLink();
	} catch {
		return false;
	}
}
