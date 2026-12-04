// Ours: upstream has no ChatMessage or FileThumbnail test beyond the pdf.js worker
// (file-thumbnail-worker.test.ts). These cover the roles, the meta row, attachments and the
// entrance.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { ChatMessage } from '#lib/components/ui/chat-message/index.js';
import { FileThumbnail } from '#lib/components/ui/file-thumbnail/index.js';

const isJSDOM = /jsdom/.test(navigator.userAgent);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));
const button = (label: string) =>
	createRawSnippet(() => ({ render: () => `<button type="button">${label}</button>` }));

/** The meta row: the last child, holding the time and the actions. */
const metaRow = (root: Element) => root.lastElementChild as HTMLElement;

describe('ChatMessage', () => {
	it('puts the user on the right in an accent bubble, the assistant on the left in plain text', () => {
		const user = render(ChatMessage, { from: 'user', children: text('Hi') }).container
			.firstElementChild as HTMLElement;
		expect(user.className).toContain('self-end');
		expect(user.style.transformOrigin).toBe('right bottom');
		const bubble = user.firstElementChild as HTMLElement;
		expect(bubble.textContent).toBe('Hi');
		expect(bubble.className).toContain(
			'bg-[color-mix(in_oklab,var(--accent),var(--background)_45%)]',
		);
		expect(bubble.className).toContain('text-pretty');

		const assistant = render(ChatMessage, { from: 'assistant', children: text('Hello') }).container
			.firstElementChild as HTMLElement;
		expect(assistant.className).toContain('self-start');
		expect(assistant.style.transformOrigin).toBe('left bottom');
		const reply = assistant.firstElementChild as HTMLElement;
		expect(reply.className).not.toContain('bg-');
		expect(reply.className).not.toContain('text-pretty');
	});

	it('shows the time on user messages only, and hides the meta row until hover', () => {
		const user = render(ChatMessage, {
			from: 'user',
			time: 'Wednesday 6:08 PM',
			actions: button('Copy'),
			children: text('Hi'),
		}).container.firstElementChild!;
		const row = metaRow(user);
		expect(row.textContent).toContain('Wednesday 6:08 PM');
		expect(row.querySelector('button')?.textContent).toBe('Copy');
		expect(row.className).toContain('opacity-0');
		expect(row.className).toContain('group-hover:opacity-100');

		const assistant = render(ChatMessage, {
			from: 'assistant',
			time: 'Wednesday 6:08 PM',
			actions: button('Regenerate'),
			children: text('Hello'),
		}).container.firstElementChild!;
		expect(metaRow(assistant).textContent).not.toContain('Wednesday');
		expect(metaRow(assistant).querySelector('button')?.textContent).toBe('Regenerate');
	});

	it('drops the bubble for an attachment-only message, and the meta row without time or actions', () => {
		const root = render(ChatMessage, {
			from: 'user',
			files: [{ url: 'https://example.test/a.png', mediaType: 'image/png' }],
		}).container.firstElementChild!;
		expect(root.children).toHaveLength(1);
		expect(root.querySelector('img')?.getAttribute('src')).toBe('https://example.test/a.png');
	});

	it.skipIf(isJSDOM)('rises in, and skips the entrance with `initial={false}`', async () => {
		const rising = render(ChatMessage, { from: 'user', children: text('New') }).container
			.firstElementChild as HTMLElement;
		expect(Number(getComputedStyle(rising).opacity)).toBeLessThan(0.5);
		await wait(600);
		expect(getComputedStyle(rising).opacity).toBe('1');

		const sent = render(ChatMessage, { from: 'user', initial: false, children: text('Old') })
			.container.firstElementChild as HTMLElement;
		expect(getComputedStyle(sent).opacity).toBe('1');
	});
});

describe('FileThumbnail', () => {
	let created: number;
	let revoked: string[];
	beforeEach(() => {
		created = 0;
		revoked = [];
		vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:test-${++created}`);
		vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => void revoked.push(url));
	});
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('shows a local image through one object URL, revoked when the last thumbnail goes', () => {
		const file = new File(['x'], 'cat.png', { type: 'image/png' });
		const a = render(FileThumbnail, { file, size: 48 });
		const b = render(FileThumbnail, { file, size: 48 });
		flushSync();
		expect(a.container.querySelector('img')?.getAttribute('src')).toBe('blob:test-1');
		expect(b.container.querySelector('img')?.getAttribute('src')).toBe('blob:test-1');
		expect(a.container.querySelector('img')?.getAttribute('alt')).toBe('cat.png');
		expect(created).toBe(1);
		a.unmount();
		expect(revoked).toEqual([]);
		b.unmount();
		expect(revoked).toEqual(['blob:test-1']);
	});

	it('falls back to the document glyph for a remote image that fails, and for other remote types', async () => {
		const { container } = render(FileThumbnail, {
			file: { url: 'https://example.test/gone.png', mediaType: 'image', filename: 'gone.png' },
			size: 64,
		});
		container.querySelector('img')!.dispatchEvent(new Event('error'));
		flushSync();
		expect(container.querySelector('img')).toBeNull();
		expect(container.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('gone.png');

		const doc = render(FileThumbnail, {
			file: { url: 'https://example.test/notes.txt', mediaType: 'text/plain' },
			size: 64,
		}).container;
		expect(doc.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('Attachment');
		// Never a spinner: a remote file has nothing pending.
		expect(doc.querySelector('[role=status]')).toBeNull();
	});

	it('sizes the square, and takes an explicit radius', () => {
		const box = render(FileThumbnail, {
			file: { url: 'https://example.test/a.pdf', mediaType: 'application/pdf' },
			size: 40,
			radius: 6,
		}).container.firstElementChild as HTMLElement;
		expect(box.style.width).toBe('40px');
		expect(box.style.height).toBe('40px');
		expect(box.style.borderRadius).toBe('6px');
		// 16px floor for the glyph.
		expect(box.querySelector('svg')?.getAttribute('width')).toBe('16');
	});
});
