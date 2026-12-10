<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ d26eb157 (ShowTheMathDemo) -->
<script lang="ts">
	// Svelte: upstream's page draws the Switch flavor the site is set to; this one draws the Base
	// UI flavor, the only one ported.
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import MathList from './math-list.svelte';
	import { MATH_CODE } from './code.js';

	let showMath = $state(true);
	const shape = useShape();
</script>

<ComponentPreview code={MATH_CODE}>
	<div class="flex w-full max-w-sm flex-col items-center gap-4">
		<div class={cn('w-full border border-border/60', shape.container)}>
			<MathList {showMath} />
		</div>
		<Switch label="Show the math" checked={showMath} onToggle={() => (showMath = !showMath)} />
	</div>
</ComponentPreview>
