<!-- Ported from mickadesign/fluid-functionalism app/docs/dialog/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. PENDING(sidebar): the "With a sidebar" section needs
	// the Sidebar component and the dialog-sidebar block.
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Dialog,
		DialogTrigger,
		DialogContent,
		DialogHeader,
		DialogFooter,
		DialogTitle,
		DialogDescription,
		DialogClose,
	} from '#lib/components/ui/dialog/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { dialogProps, dialogSlotProps, dialogContentProps } from '#lib/docs/api/dialog.js';

	const basicCode = `\u003cscript lang="ts">
  import { Button } from '$lib/components/ui/button';
  import {
    Dialog, DialogTrigger, DialogContent,
    DialogHeader, DialogFooter, DialogTitle,
    DialogDescription, DialogClose,
  } from '$lib/components/ui/dialog';
\u003c/script>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="tertiary" {...props}>Open dialog</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="sm">
    <DialogHeader>
      <DialogTitle>Create teamspace</DialogTitle>
      <DialogDescription>
        Add a new teamspace to organize your projects.
      </DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose>
        {#snippet render(props)}<Button variant="ghost" {...props}>Cancel</Button>{/snippet}
      </DialogClose>
      <Button>Create</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`;

	const sizesCode = `<!-- sm 400 · lg 540 · xl 880; 1 notch narrower in compact regions -->
<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="secondary" {...props}>Small</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="sm">…</DialogContent>
</Dialog>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="secondary" {...props}>Large</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="lg">…</DialogContent>
</Dialog>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="secondary" {...props}>Extra large</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="xl">…</DialogContent>
</Dialog>`;

	const sizes = [
		{ size: 'sm', label: 'Small' },
		{ size: 'lg', label: 'Large' },
		{ size: 'xl', label: 'Extra large' },
	] as const;
</script>

<svelte:head>
	<title>Dialog · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet sizeDemo(size: 'sm' | 'lg' | 'xl', label: string)}
	<Dialog>
		<DialogTrigger>
			{#snippet render(props)}<Button variant="secondary" {...props}>{label}</Button>{/snippet}
		</DialogTrigger>
		<DialogContent {size}>
			<DialogHeader>
				<DialogTitle>{label} dialog</DialogTitle>
				<DialogDescription>
					{size === 'xl'
						? '880px: 2 columns, a table, or a sidebar beside a panel.'
						: size === 'lg'
							? '540px: a short form, or a longer confirmation.'
							: '400px: a confirmation, 1 field, a short message.'}
				</DialogDescription>
			</DialogHeader>
			<DialogFooter>
				<DialogClose>
					{#snippet render(props)}<Button variant="ghost" {...props}>Close</Button>{/snippet}
				</DialogClose>
			</DialogFooter>
		</DialogContent>
	</Dialog>
{/snippet}

<DocPage title="Dialog" slug="dialog" description="3 widths, spring in and out.">
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<Dialog>
				<DialogTrigger>
					{#snippet render(props)}<Button variant="tertiary" {...props}>Open dialog</Button
						>{/snippet}
				</DialogTrigger>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Create teamspace</DialogTitle>
						<DialogDescription>
							Add a new teamspace to organize your projects and collaborate with your team.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<DialogClose>
							{#snippet render(props)}<Button variant="ghost" {...props}>Cancel</Button>{/snippet}
						</DialogClose>
						<Button>Create</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Sizes">
		<p class="text-site-body text-muted-foreground">
			3 widths: <code>sm</code> for a confirmation, <code>lg</code> for a short form,
			<code>xl</code> for a layout of its own.
		</p>
		<ComponentPreview code={sizesCode}>
			<div class="flex flex-wrap items-center gap-2">
				{#each sizes as { size, label } (size)}
					{@render sizeDemo(size, label)}
				{/each}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Dialog">
		<PropsTable props={dialogProps} />
	</DocSection>

	<DocSection title="API Reference — DialogTrigger / DialogClose">
		<PropsTable props={dialogSlotProps} />
	</DocSection>

	<DocSection title="API Reference — DialogContent">
		<PropsTable props={dialogContentProps} />
	</DocSection>
</DocPage>
