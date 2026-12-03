import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Two test projects run the same component tests:
//   unit     jsdom, what upstream's own suite runs
//   browser  real Chromium through Playwright, for pointer, layout and animation timing
// Node-only tests (registry, scripts) are `*.node.test.ts` and run in `unit` only.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: adapter(),
			prerender: { handleHttpError: 'fail' },
		}),
	],
	test: {
		projects: [
			{
				extends: true,
				resolve: { conditions: ['browser'] },
				test: {
					name: 'unit',
					environment: 'jsdom',
					environmentOptions: { jsdom: { pretendToBeVisual: true, url: 'http://localhost' } },
					setupFiles: ['./vitest-setup.ts'],
					include: ['tests/**/*.test.ts'],
					exclude: ['tests/**/*.browser.test.ts'],
				},
			},
			{
				extends: true,
				resolve: { conditions: ['browser'] },
				// Every dependency the browser tests reach is known up front, so Vite never finds a new
				// one mid-run and reloads the page (a first-run failure on a cold cache, as in CI). The
				// primitives are Svelte source, compiled by the Svelte plugin rather than pre-bundled.
				optimizeDeps: {
					include: [
						'motion',
						'class-variance-authority',
						'clsx',
						'tailwind-merge',
						'@lucide/svelte',
						'@testing-library/user-event',
					],
					exclude: ['@mattpilott/base-ui-svelte'],
				},
				test: {
					name: 'browser',
					setupFiles: ['./vitest-setup.ts'],
					include: ['tests/**/*.test.ts'],
					exclude: ['tests/**/*.node.test.ts'],
					browser: {
						enabled: true,
						headless: true,
						screenshotFailures: false,
						provider: playwright({
							launchOptions: executablePath ? { executablePath } : {},
						}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
		],
		retry: process.env.CI ? 1 : 0,
	},
});
