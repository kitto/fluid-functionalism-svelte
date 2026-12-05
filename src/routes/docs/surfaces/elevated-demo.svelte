<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 6c7bfa59 (ElevatedDemo) -->
<script lang="ts">
	// Elevated primitive — preview shows nested boxes, code shows source.
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import DarkPreview from './dark-preview.svelte';
	import { demoRadius } from './surfaces.js';
	import { ELEVATED_SOURCE } from './code.js';

	const shape = useShape();
	const panel = $derived(demoRadius(shape.variant).panel);
</script>

<DarkPreview code={ELEVATED_SOURCE} padding="compact">
	<div class="dark w-full">
		<div
			class={cn('flex flex-col gap-3 p-5 w-full max-w-[480px] mx-auto', panel, surfaceClasses(1))}
		>
			<span class="text-site-caption text-muted-foreground">Page</span>
			<Elevated offset={2} class={cn('p-5 flex flex-col gap-3', panel)}>
				<span class="text-site-caption text-muted-foreground">Card</span>
				<Elevated offset={2} class={cn('p-5 flex flex-col gap-3', panel)}>
					<span class="text-site-caption text-muted-foreground">Popover</span>
					<Elevated offset={2} class={cn('p-5', panel)}>
						<span class="text-site-caption text-muted-foreground">Menu</span>
					</Elevated>
				</Elevated>
			</Elevated>
		</div>
	</div>
</DarkPreview>
