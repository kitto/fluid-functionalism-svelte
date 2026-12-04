// Ours: ComponentPreview's Code tab shows the sample colored at build time, or the plain
// text when the page has no colors for it (as upstream before its worker answers).
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import PreviewDemo from './fixtures/docs/PreviewDemo.svelte';

const CODE = '\n<Button>Save</Button>\n';
const COLORS = {
	style: '--shiki-dark:#e1e4e8;--shiki-light:#24292e;--shiki-dark-bg:#24292e;--shiki-light-bg:#fff',
	styles: [
		'--shiki-dark:#E1E4E8;--shiki-light:#24292E',
		'--shiki-dark:#85E89D;--shiki-light:#22863A',
	],
	lines: [
		[
			['<', 0],
			['Button', 1],
			['>Save</', 0],
			['Button', 1],
			['>', 0],
		],
	] as [string, number][][],
};

describe('ComponentPreview code tab', () => {
	it('shows the colored sample', async () => {
		const { container } = render(PreviewDemo, {
			code: CODE,
			highlighted: { [CODE.trim()]: COLORS },
		});
		await userEvent.click(screen.getByRole('tab', { name: 'Code' }));
		const pre = container.querySelector('pre.shiki');
		expect(pre).not.toBeNull();
		expect(pre!.textContent).toBe('<Button>Save</Button>');
		const tag = pre!.querySelectorAll('.line > span')[1] as HTMLElement;
		expect(tag.textContent).toBe('Button');
		expect(tag.style.getPropertyValue('--shiki-light').trim()).toBe('#22863A');
		expect(tag.style.getPropertyValue('--shiki-dark').trim()).toBe('#85E89D');
		// The frame's surface shows through the theme's own background.
		expect(pre!.parentElement!.className).toContain('[&_.shiki]:!bg-transparent');
	});

	it('falls back to the plain text', async () => {
		const { container } = render(PreviewDemo, { code: CODE, highlighted: {} });
		await userEvent.click(screen.getByRole('tab', { name: 'Code' }));
		expect(container.querySelector('pre.shiki')).toBeNull();
		expect(container.querySelector('pre code')!.textContent).toBe('<Button>Save</Button>');
	});
});
