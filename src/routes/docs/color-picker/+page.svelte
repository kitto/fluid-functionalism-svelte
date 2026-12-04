<!-- Ported from mickadesign/fluid-functionalism app/docs/color-picker/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { ColorPicker, ColorPickerPopover } from '#lib/components/ui/color-picker/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { colorPickerProps, popoverProps } from '#lib/docs/api/color-picker.js';
	import {
		basicCode,
		popoverCode,
		swatchesCode,
		oklchCode,
		controlledCode,
		removeCode,
	} from './code.js';

	let color = $state('#6B97FF');
	let removableColor = $state<string | null>('#6B97FF');
</script>

<svelte:head>
	<title>Color Picker · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Color Picker"
	slug="color-picker"
	description="Color picker with HEX, RGB, HSL, and OKLCH formats, alpha channel, optional swatches, and an eyedropper. Available as an inline panel or popover."
>
	<DocSection title="Default">
		<ComponentPreview code={basicCode}>
			<ColorPicker defaultValue="#6B97FF" />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Popover">
		<ComponentPreview code={popoverCode}>
			<ColorPickerPopover triggerLabel="Fill" defaultValue="#6B97FF" />
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Swatches">
		<ComponentPreview code={swatchesCode}>
			<ColorPicker
				defaultValue="#6B97FF"
				swatches={[
					'#000000',
					'#FFFFFF',
					'#FF3B30',
					'#F0F0F0',
					'#E5E5E5',
					'#D0D0D0',
					'rgba(0,0,0,0.5)',
				]}
			/>
		</ComponentPreview>
	</DocSection>

	<DocSection title="OKLCH Format">
		<ComponentPreview code={oklchCode}>
			<ColorPicker defaultFormat="oklch" defaultValue="#6B97FF" />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Controlled">
		<ComponentPreview code={controlledCode}>
			<div class="flex flex-col gap-3 items-start">
				<ColorPicker value={color} onValueChange={(v) => (color = v)} />
				<p class="text-site-body text-muted-foreground">
					Current: <span class="font-mono">{color}</span>
				</p>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Removable Trigger">
		<ComponentPreview code={removeCode}>
			{#if removableColor}
				<ColorPickerPopover
					triggerLabel="Fill"
					triggerShowRemove
					onTriggerRemove={() => (removableColor = null)}
					value={removableColor}
					onValueChange={(v) => (removableColor = v)}
				/>
			{:else}
				<button
					type="button"
					onclick={() => (removableColor = '#6B97FF')}
					class="text-site-body text-muted-foreground hover:text-foreground border border-dashed border-border px-3 h-9 rounded-lg cursor-pointer"
				>
					+ Add fill
				</button>
			{/if}
		</ComponentPreview>
	</DocSection>

	<DocSection title="Eyedropper Support">
		<p class="text-site-body text-muted-foreground">
			The eyedropper uses the native
			<code class="font-mono text-site-caption">window.EyeDropper</code> API (Chromium-based browsers).
			It is automatically hidden in browsers that do not support it.
		</p>
	</DocSection>

	<DocSection title="ColorPicker Props">
		<PropsTable props={colorPickerProps} />
	</DocSection>

	<DocSection title="ColorPickerPopover Props">
		<PropsTable props={popoverProps} />
	</DocSection>
</DocPage>
