<!-- Fixture for tests/docs-component-preview.test.ts: a preview under the docs' highlight map. -->
<script lang="ts">
	import ComponentPreview from '../../../src/lib/docs/component-preview.svelte';
	import { setHighlighted, type HighlightedCode } from '../../../src/lib/docs/highlighted.js';

	let { code, highlighted }: { code: string; highlighted?: Record<string, HighlightedCode> } =
		$props();

	setHighlighted(() => highlighted);
</script>

<ComponentPreview {code}>
	<p>Demo</p>
</ComponentPreview>
