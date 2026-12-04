<!-- Ported from mickadesign/fluid-functionalism registry/default/file-thumbnail.tsx @ 6c7bfa59 (FileThumbnail) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import {
		objectUrlOf,
		renderPdfFirstPage,
		subscribeObjectUrl,
		type FileThumbnailProps,
		type RemoteFile,
	} from './file-thumbnail.js';

	let { file, size, radius, class: className }: FileThumbnailProps = $props();
	const shape = useShape();
	// Only a local File can be read: object URLs and the PDF render need its bytes.
	const local = $derived('url' in file ? null : file);
	const type = $derived(local ? local.type : (file as RemoteFile).mediaType);
	const name = $derived(local ? local.name : ((file as RemoteFile).filename ?? 'Attachment'));
	// A remote media type may be the bare top-level segment ("image").
	const isImage = $derived(type === 'image' || type.startsWith('image/'));
	const isPdf = $derived(local !== null && type === 'application/pdf');

	// The URL exists from the commit on, so the first render has none. That
	// one-frame "before URL" state is covered by the bg-accent (no fallback
	// icon shown for images), so the transition is visually clean.
	// Svelte: subscribed in an effect, for useSyncExternalStore.
	let objectUrl = $state<string | null>(null);
	$effect(() => {
		const image = isImage ? local : null;
		if (!image) return;
		const release = subscribeObjectUrl(image);
		objectUrl = objectUrlOf(image);
		return () => {
			release();
			objectUrl = null;
		};
	});
	// A remote image can fail to load (an expired signed URL in a saved
	// conversation); a local object URL cannot. Remember the URL that failed
	// and fall back to the document glyph, as a failed PDF does.
	let failedUrl = $state<string | null>(null);
	const remoteUrl = $derived(!local && isImage ? (file as RemoteFile).url : null);
	const imageUrl = $derived(local ? objectUrl : remoteUrl !== failedUrl ? remoteUrl : null);

	// PDFs need async rendering — loading flash is unavoidable for the first
	// ~100–300ms while pdfjs loads. Falls back to the generic icon on error
	// (corrupt/password-protected file, CDN worker blocked).
	// The last render stays up while a new one is on its way (a size change
	// doesn't flash the spinner); a failure only counts for the file and size
	// it happened to.
	let pdf = $state<{
		url: string | null;
		failed: { file: File; size: number } | null;
	}>({ url: null, failed: null });
	// Svelte: cleared before the DOM updates, for state set during render.
	$effect.pre(() => {
		if (isPdf) return;
		untrack(() => {
			if (pdf.url !== null || pdf.failed !== null) pdf = { url: null, failed: null };
		});
	});
	$effect(() => {
		if (!isPdf || !local) return;
		const pdfFile = local;
		const width = size;
		let cancelled = false;
		renderPdfFirstPage(pdfFile, width)
			.then((url) => {
				if (!cancelled) pdf = { url, failed: null };
			})
			.catch(() => {
				if (!cancelled) pdf = { ...pdf, failed: { file: pdfFile, size: width } };
			});
		return () => {
			cancelled = true;
		};
	});
	const pdfUrl = $derived(isPdf ? pdf.url : null);
	const pdfError = $derived(pdf.failed?.file === local && pdf.failed.size === size);

	const previewUrl = $derived(imageUrl ?? pdfUrl);
	// Spinner only while a preview is genuinely pending; anything that can't
	// produce one (failed PDF, unsupported type) gets the generic icon instead.
	const isPending = $derived(
		(isImage && local !== null && !imageUrl) || (isPdf && !pdfUrl && !pdfError),
	);
	const glyph = $derived(Math.max(16, size * 0.35));
</script>

<!-- Keep className radius overrides working at the default. Inline
     geometry is reserved for an explicit nested-radius calculation. -->
<div
	class={cn(
		// Paint the hairline over the preview: unlike a border, it costs no
		// space, and pure neutral ink stays clean over every surface tint.
		'relative shrink-0 overflow-hidden bg-accent outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10',
		shape.bg,
		className,
	)}
	style:width="{size}px"
	style:height="{size}px"
	style:border-radius={radius == null ? undefined : `${radius}px`}
>
	{#if previewUrl}
		<img
			src={previewUrl}
			alt={name}
			onerror={() => {
				if (remoteUrl) failedUrl = remoteUrl;
			}}
			class="absolute inset-0 w-full h-full object-cover"
		/>
	{:else if isPending}
		<!-- Circular spinner while we wait for the preview to be ready.
		     Used for both images (brief URL-creation gap) and PDFs (longer
		     pdfjs render). The thin ring is mostly subtle (border-border)
		     with one quadrant accented (border-t-muted-foreground) so the
		     `animate-spin` rotation reads as a moving arc. -->
		<div class="absolute inset-0 flex items-center justify-center">
			<div
				class="w-6 h-6 rounded-full border-2 border-border border-t-muted-foreground animate-spin"
				aria-label="Loading preview"
				role="status"
			></div>
		</div>
	{:else}
		<!-- Generic document glyph for files with no renderable preview.
		     Inline SVG (not the icon system) so the thumbnail stays
		     self-contained for registry consumers. -->
		<div
			class="absolute inset-0 flex items-center justify-center text-muted-foreground"
			role="img"
			aria-label={name}
		>
			<svg
				width={glyph}
				height={glyph}
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
				<path d="M14 3v5h5" />
			</svg>
		</div>
	{/if}
</div>
