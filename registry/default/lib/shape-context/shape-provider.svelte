<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/shape-context.tsx @ d26eb157 (ShapeProvider) -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import {
		hasShapeProvider,
		setShapeContext,
		shapeMap,
		type ShapeVariant,
	} from './shape-context.js';

	let {
		children,
		defaultShape = 'rounded',
	}: {
		children?: Snippet;
		defaultShape?: ShapeVariant;
	} = $props();

	let shape = $state<ShapeVariant>(untrack(() => defaultShape));
	// A provider inside another scopes its subtree only (one column of a demo
	// drawn in a fixed shape): the page-wide radius stays the outer one's.
	const nested = hasShapeProvider();
	let transitionTimeout: ReturnType<typeof setTimeout> | null = null;

	// Run a state change under the `.transitioning` guard (added + reflow-flushed
	// first so the 180ms border-radius cross-fade applies). Clearing the previous
	// timeout first keeps a double-press from removing the class mid-fade.
	function transitionShape(callback: () => void) {
		const root = document.documentElement;
		root.classList.add('transitioning');
		void root.offsetHeight;
		callback();
		if (transitionTimeout) clearTimeout(transitionTimeout);
		transitionTimeout = setTimeout(() => root.classList.remove('transitioning'), 200);
	}

	function setShape(next: ShapeVariant) {
		transitionShape(() => {
			shape = next;
		});
	}

	// Publish the current element radius as a CSS custom property so plain-CSS
	// consumers that can't read React context stay in sync with the shape
	// system — e.g. the @layer base :focus-visible fallback ring in
	// globals.css. Set on <html> so portalled content sees it too.
	$effect(() => {
		if (nested) return;
		document.documentElement.style.setProperty(
			'--shape-input-radius',
			`${shapeMap[shape].bgRadius}px`,
		);
	});

	setShapeContext({
		get shape() {
			return shape;
		},
		setShape,
		get classes() {
			return shapeMap[shape];
		},
	});
</script>

{@render children?.()}
