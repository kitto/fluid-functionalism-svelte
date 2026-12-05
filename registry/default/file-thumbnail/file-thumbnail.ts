// Ported from mickadesign/fluid-functionalism registry/default/file-thumbnail.tsx @ 033f95e7
// Svelte: the component is `file-thumbnail.svelte`; this file keeps the types, the pdf.js
// loader and the object URL registry.

// ─── Lazy pdfjs loader ────────────────────────────────────────────────────
// Imports pdfjs-dist on first PDF, caches the module, and points the worker
// at the matching CDN build. Consumers don't need bundler-side worker config.
// Sites whose CSP blocks jsDelivr call `setPdfWorkerSrc` with a worker they
// host themselves (copy `pdfjs-dist/build/pdf.worker.min.mjs` to `public/`).
type PdfjsModule = typeof import('pdfjs-dist');
let pdfjsPromise: Promise<PdfjsModule> | null = null;
let pdfWorkerSrc: string | null = null;

function setPdfWorkerSrc(src: string) {
	pdfWorkerSrc = src;
	// Already loaded: retarget it, so the next PDF uses the new worker.
	void pdfjsPromise?.then((mod) => {
		mod.GlobalWorkerOptions.workerSrc = src;
	});
}

async function loadPdfjs(): Promise<PdfjsModule> {
	if (!pdfjsPromise) {
		pdfjsPromise = import('pdfjs-dist').then((mod) => {
			if (pdfWorkerSrc) {
				mod.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;
			} else if (!mod.GlobalWorkerOptions.workerSrc) {
				mod.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${mod.version}/build/pdf.worker.min.mjs`;
			}
			return mod;
		});
	}
	return pdfjsPromise;
}

async function renderPdfFirstPage(file: File, targetWidth: number): Promise<string> {
	const pdfjs = await loadPdfjs();
	const buffer = await file.arrayBuffer();
	const pdf = await pdfjs.getDocument({ data: buffer }).promise;
	const page = await pdf.getPage(1);
	const baseViewport = page.getViewport({ scale: 1 });
	const scale = (targetWidth * 2) / baseViewport.width; // 2× for retina
	const viewport = page.getViewport({ scale });
	const canvas = document.createElement('canvas');
	canvas.width = viewport.width;
	canvas.height = viewport.height;
	await page.render({ canvas, viewport }).promise;
	return canvas.toDataURL('image/png');
}

// ─── Object URLs ──────────────────────────────────────────────────────────
// One blob URL per File while any thumbnail shows it: subscribing creates it,
// the last unsubscribe revokes it. Created at subscription rather than in a
// memo, so StrictMode's simulated unmount/remount revokes the URL and then
// mints a fresh one, instead of leaving a revoked `blob:` URL on screen.
const objectUrls = new Map<File, { url: string; users: number }>();

function subscribeObjectUrl(file: File) {
	let entry = objectUrls.get(file);
	if (!entry) {
		entry = { url: URL.createObjectURL(file), users: 0 };
		objectUrls.set(file, entry);
	}
	entry.users += 1;
	const held = entry;
	return () => {
		held.users -= 1;
		if (held.users === 0) {
			URL.revokeObjectURL(held.url);
			objectUrls.delete(file);
		}
	};
}

/** Svelte: the store's snapshot, for useSyncExternalStore's getSnapshot. */
function objectUrlOf(file: File): string | null {
	return objectUrls.get(file)?.url ?? null;
}

// ─── File thumbnail ───────────────────────────────────────────────────────
// Read-only square preview of a File. Images use object-cover via
// `URL.createObjectURL`; PDFs render the first page via pdfjs; while either is
// resolving a spinner is shown. Self-contained (outline + surface + sizing) so
// it can be reused both inside the composer's preview row and to render
// already-sent attachments in a chat transcript.
/** A file that lives at a URL: an attachment loaded back from a saved
 *  conversation, or one the assistant produced. The shape of the AI SDK's
 *  file part. */
interface RemoteFile {
	url: string;
	mediaType: string;
	filename?: string;
}

interface FileThumbnailProps {
	/** A File from an input, or a `{ url, mediaType }` file that lives at a
	 *  URL. Remote images show; other remote types get the document glyph. */
	file: File | RemoteFile;
	/** Side length of the square thumbnail in pixels. */
	size: number;
	/** Explicit corner radius for a known nested inset. Defaults to the active
	 *  shape's regular image/control radius. */
	radius?: number;
	class?: string;
}

export { loadPdfjs, renderPdfFirstPage, setPdfWorkerSrc, subscribeObjectUrl, objectUrlOf };
export type { FileThumbnailProps, RemoteFile };
