<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/hero.tsx @ 6c7bfa59 (SkillExamples) -->
<script lang="ts">
	// Svelte: ComponentPreview has no `inspectable` here (nothing to turn off).
	import DocSection from '#lib/docs/doc-section.svelte';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import MenuExample from './menu-example.svelte';
	import CopyExample from './copy-example.svelte';
	import PressExample from './press-example.svelte';
	import TabsExample from './tabs-example.svelte';

	/** One example per recipe the skill teaches: weight without reflow, fluid
	 *  hover, the icon swap, and a press that never warps. */
	const EXAMPLES = [
		{
			label: 'Tabs',
			caption: 'Active labels get heavier without shifting neighboring tabs.',
			Example: TabsExample,
		},
		{
			label: 'Menu',
			caption: 'One highlight follows your pointer smoothly between menu items.',
			Example: MenuExample,
		},
		{
			label: 'Copy field',
			caption: 'Hover and click anywhere on the text to copy.',
			Example: CopyExample,
		},
		{
			label: 'Button press',
			caption: 'Buttons scale down the same size no matter the width.',
			Example: PressExample,
		},
	];
</script>

<!-- The Examples section: one subsection per example, every one looping
     while it is on screen. Subsection titles use the docs' h3 (15px
     semibold), tucked against their caption like a section title is. -->
<DocSection title="Examples">
	<p class="text-site-body text-muted-foreground">
		What your agent writes on its own, next to what it writes with the skill.
	</p>
	{#each EXAMPLES as { label, caption, Example }, i (label)}
		<div class={cn('flex flex-col gap-4', i === 0 ? 'mt-2' : 'mt-6')}>
			<h3
				class="-mb-2 text-site-subtitle text-foreground leading-none"
				style:font-variation-settings={fontWeights.semibold}
			>
				{label}
			</h3>
			<p class="text-site-body text-muted-foreground">{caption}</p>
			<ComponentPreview hideHeader>
				<div class="flex w-full justify-center">
					<Example />
				</div>
			</ComponentPreview>
		</div>
	{/each}
</DocSection>
