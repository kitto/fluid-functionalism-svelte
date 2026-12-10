<!-- Ported from mickadesign/fluid-functionalism app/docs/dialog/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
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
	import { SettingsDialog } from '#lib/components/dialog-sidebar/index.js';
	import { basicCode, sizesCode, sidebarCode } from './code.js';

	const sizes = [
		{ size: 'sm', label: 'Small' },
		{ size: 'lg', label: 'Large' },
		{ size: 'xl', label: 'Extra large' },
	] as const;

	let settingsOpen = $state(false);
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

	<DocSection title="With a sidebar">
		<p class="text-site-body text-muted-foreground">
			The <code>dialog-sidebar</code> block: an <code>xl</code> dialog, a Sidebar of sections, a
			scrolling panel. Below <code>sm</code> a Select takes over.
		</p>
		<ComponentPreview code={sidebarCode}>
			<Button variant="secondary" onclick={() => (settingsOpen = true)}>Open settings</Button>
			<SettingsDialog open={settingsOpen} onOpenChange={(next) => (settingsOpen = next)} />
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
