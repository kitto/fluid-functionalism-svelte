<!-- Ported from mickadesign/fluid-functionalism app/docs/button/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section waits for the playgrounds
	// (not in version 1).
	import { Button } from '#lib/components/ui/button/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { buttonProps } from '#lib/docs/api/button.js';

	const variantsCode = `\u003cscript lang="ts">
  import { Button } from '$lib/components/ui/button';
\u003c/script>

<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="tertiary">Tertiary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="destructive">Delete</Button>

<!-- Full width: w-full stretches a button to its container. A w-fit
     container hugs the row above, so the column shares its width. -->
<div class="flex w-fit flex-col gap-8">
  <div class="flex items-center gap-2"><!-- the 5 buttons above --></div>
  <div class="flex flex-col gap-2">
    <Button variant="primary" class="w-full">Primary</Button>
    <Button variant="secondary" class="w-full">Secondary</Button>
    <Button variant="tertiary" class="w-full">Tertiary</Button>
    <Button variant="ghost" class="w-full">Ghost</Button>
    <Button variant="destructive" class="w-full">Delete</Button>
  </div>
</div>`;

	const iconsCode = `\u003cscript lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Plus, ArrowRight, Search } from '@lucide/svelte';
\u003c/script>

<Button leadingIcon={Plus}>Create</Button>
<Button variant="secondary" trailingIcon={ArrowRight}>Next</Button>
<Button variant="tertiary" leadingIcon={Search} trailingIcon={ArrowRight}>
  Search
</Button>`;

	const shortcutCode = `\u003cscript lang="ts">
  import { Button } from '$lib/components/ui/button';
\u003c/script>

<!-- The caps take a trailing icon's tighter right padding. They only
     show the keys: bind them yourself. -->
<Button shortcut="⌘↵">Add</Button>
<Button variant="secondary" shortcut="⌘K">Search</Button>
<Button variant="tertiary" shortcut={['Ctrl', 'S']}>Save</Button>`;

	const loadingCode = `\u003cscript lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Loader } from '@lucide/svelte';
\u003c/script>

<Button loading>Loading</Button>
<Button variant="secondary" loading leadingIcon={Loader}>Saving</Button>
<Button disabled>Disabled</Button>`;

	const plus = useIcon('plus');
	const arrowRight = useIcon('arrow-right');
	const search = useIcon('search');
	const loader = useIcon('loader');

	let loading = $state(false);
</script>

<svelte:head>
	<title>Button · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Button"
	slug="button"
	description="Versatile button with variants, sizes, loading state, and icon support."
>
	<DocSection title="Variants">
		<p class="text-site-body text-muted-foreground">
			5 variants, inline or full width: add <code>class="w-full"</code>
			to stretch one to its container.
		</p>
		<ComponentPreview code={variantsCode}>
			<!-- w-fit: the frame hugs the inline row, and the full-width column
			     below inherits exactly that width. -->
			<div class="flex w-fit max-w-full flex-col gap-8">
				<div class="flex items-center gap-2">
					<Button variant="primary">Primary</Button>
					<Button variant="secondary">Secondary</Button>
					<Button variant="tertiary">Tertiary</Button>
					<Button variant="ghost">Ghost</Button>
					<Button variant="destructive">Delete</Button>
				</div>
				<div class="flex flex-col gap-2">
					<Button variant="primary" class="w-full">Primary</Button>
					<Button variant="secondary" class="w-full">Secondary</Button>
					<Button variant="tertiary" class="w-full">Tertiary</Button>
					<Button variant="ghost" class="w-full">Ghost</Button>
					<Button variant="destructive" class="w-full">Delete</Button>
				</div>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Icons">
		<ComponentPreview code={iconsCode}>
			<div class="flex flex-wrap items-center gap-2">
				<Button leadingIcon={plus()}>Create</Button>
				<Button variant="secondary" trailingIcon={arrowRight()}>Next</Button>
				<Button variant="tertiary" leadingIcon={search()} trailingIcon={arrowRight()}>Search</Button
				>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Keyboard Shortcut">
		<ComponentPreview code={shortcutCode}>
			<div class="flex flex-wrap items-center gap-2">
				<Button shortcut="⌘↵">Add</Button>
				<Button variant="secondary" shortcut="⌘K">Search</Button>
				<Button variant="tertiary" shortcut={['Ctrl', 'S']}>Save</Button>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Loading & Disabled">
		<ComponentPreview code={loadingCode}>
			<div class="flex flex-wrap items-center gap-2">
				<Button
					{loading}
					onclick={() => {
						loading = true;
						setTimeout(() => (loading = false), 2000);
					}}
				>
					Click me
				</Button>
				<Button variant="secondary" loading leadingIcon={loader()}>Saving</Button>
				<Button disabled>Disabled</Button>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={buttonProps} />
	</DocSection>
</DocPage>
