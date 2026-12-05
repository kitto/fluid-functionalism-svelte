<!-- Ported from mickadesign/fluid-functionalism lib/docs/size-attribute.tsx @ 033f95e7 (SizeAttribute) -->
<script lang="ts">
	/**
	 * Docs-site-only: mirrors the active size step onto `<html data-size>` so the
	 * plain-CSS type-scale variables in app.css (--fs-display … --fs-caption)
	 * follow the ladder. Mount once inside the root SizeProvider, next to
	 * SizeShortcut. Lives here (not in the installed size-context) so consumer
	 * apps never get a document-level side effect.
	 */
	import { useSizeContext } from '#lib/size-context/index.js';

	const ctx = useSizeContext();

	$effect(() => {
		document.documentElement.dataset.size = ctx.size;
		return () => {
			delete document.documentElement.dataset.size;
		};
	});
</script>
