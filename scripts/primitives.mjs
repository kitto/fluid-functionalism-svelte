#!/usr/bin/env node
// The primitives package, @mattpilott/base-ui-svelte, comes from npm at the version in package.json.
// This script only matters when working on both repos at once:
//
//   PRIMITIVES_DIR=../base-ui-svelte node scripts/primitives.mjs
//       build a local checkout and put it at node_modules/@mattpilott/base-ui-svelte (run after
//       `pnpm install`; the next install puts the npm version back)
//
// Without PRIMITIVES_DIR it does nothing, so older build commands that still call it keep working.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const local = process.env.PRIMITIVES_DIR && resolve(process.env.PRIMITIVES_DIR);
if (!local) {
	console.log('@mattpilott/base-ui-svelte comes from npm; nothing to do.');
	process.exit(0);
}

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
run('pnpm', ['install', '--frozen-lockfile', '--ignore-workspace'], local);
run('pnpm', ['build'], local);

const target = resolve('node_modules/@mattpilott/base-ui-svelte');
if (existsSync(target) || isLink(target)) rmSync(target, { recursive: true, force: true });
mkdirSync(dirname(target), { recursive: true });
symlinkSync(local, target, 'dir');
console.log(`node_modules/@mattpilott/base-ui-svelte -> ${local}`);

function isLink(path) {
	try {
		return lstatSync(path).isSymbolicLink();
	} catch {
		return false;
	}
}
