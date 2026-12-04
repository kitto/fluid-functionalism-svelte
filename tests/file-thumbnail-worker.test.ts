// Ported from mickadesign/fluid-functionalism tests/file-thumbnail-worker.test.ts @ 6c7bfa59
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Sites whose CSP blocks jsDelivr self-host the pdf.js worker. The setting has
// to win over the CDN default whether it lands before or after pdfjs loads.
vi.mock('pdfjs-dist', () => ({
	version: '9.9.9',
	GlobalWorkerOptions: { workerSrc: '' },
}));

const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@9.9.9/build/pdf.worker.min.mjs';

describe('FileThumbnail pdf.js worker', () => {
	beforeEach(async () => {
		vi.resetModules();
		const pdfjs = await import('pdfjs-dist');
		pdfjs.GlobalWorkerOptions.workerSrc = '';
	});

	it('defaults to the matching jsDelivr build', async () => {
		const { loadPdfjs } = await import('#lib/components/ui/file-thumbnail/index.js');
		const mod = await loadPdfjs();
		expect(mod.GlobalWorkerOptions.workerSrc).toBe(CDN);
	});

	it('uses a worker set before the first PDF', async () => {
		const { loadPdfjs, setPdfWorkerSrc } =
			await import('#lib/components/ui/file-thumbnail/index.js');
		setPdfWorkerSrc('/pdf.worker.min.mjs');
		const mod = await loadPdfjs();
		expect(mod.GlobalWorkerOptions.workerSrc).toBe('/pdf.worker.min.mjs');
	});

	it('retargets a worker set after pdfjs loaded', async () => {
		const { loadPdfjs, setPdfWorkerSrc } =
			await import('#lib/components/ui/file-thumbnail/index.js');
		const mod = await loadPdfjs();
		setPdfWorkerSrc('/pdf.worker.min.mjs');
		await loadPdfjs();
		expect(mod.GlobalWorkerOptions.workerSrc).toBe('/pdf.worker.min.mjs');
	});
});
