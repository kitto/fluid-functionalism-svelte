<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 6c7bfa59 (ColorPickerDemo) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import {
		ColorPicker,
		ColorPickerPortalContainer,
	} from '#lib/components/ui/color-picker/index.js';
	import DarkPreview from './dark-preview.svelte';
	import { demoRadius } from './surfaces.js';
	import { COLOR_PICKER_CODE } from './code.js';

	const shape = useShape();
	const panel = $derived(demoRadius(shape.variant).panel);
	let containerEl = $state<HTMLDivElement | null>(null);
</script>

<DarkPreview code={COLOR_PICKER_CODE} padding="compact">
	<div
		bind:this={containerEl}
		class={cn(
			'dark relative w-full overflow-hidden flex items-start justify-center min-h-[520px] py-12 bg-background',
			panel,
		)}
	>
		<ColorPickerPortalContainer value={containerEl}>
			<ColorPicker defaultValue="#6B97FF" formatOpen />
		</ColorPickerPortalContainer>
	</div>
</DarkPreview>
