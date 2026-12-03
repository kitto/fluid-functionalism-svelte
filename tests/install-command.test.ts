// Ours: the docs' install command, which can install several registry items at once.
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import InstallCommand from '../src/lib/docs/install-command.svelte';

describe('InstallCommand', () => {
	it('adds one item', () => {
		render(InstallCommand, { slug: 'springs' });
		expect(screen.getByTestId('install-command').textContent?.trim()).toMatch(
			/^npx shadcn-svelte@latest add \S*\/r\/springs\.json$/,
		);
	});

	it('adds several items in one command', () => {
		render(InstallCommand, { slug: ['springs', 'motion'] });
		expect(screen.getByTestId('install-command').textContent?.trim()).toMatch(
			/^npx shadcn-svelte@latest add \S*\/r\/springs\.json \S*\/r\/motion\.json$/,
		);
	});
});
