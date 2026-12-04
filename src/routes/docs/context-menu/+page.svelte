<!-- Ported from mickadesign/fluid-functionalism app/docs/context-menu/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import {
		ArrowLeft,
		ArrowRight,
		RotateCw,
		Copy,
		Link,
		Mail,
		Share,
		Pencil,
		Trash2,
	} from '@lucide/svelte';
	import {
		ContextMenu,
		ContextMenuContent,
		ContextMenuTrigger,
	} from '#lib/components/ui/context-menu/index.js';
	import {
		Dropdown,
		DropdownSeparator,
		DropdownSub,
		DropdownSubContent,
		DropdownSubTrigger,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { presence } from '#lib/motion/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/context-menu.js';
	import ShareRowStill from './share-row-still.svelte';
	import { basicCode, filterCode } from './code.js';

	const FILES = ['Q3 report.pdf', 'Roadmap.fig', 'Notes.md'];

	// Basic: the page opens on the menu as a right-click shows it, a still drawn
	// with the same parts. The pointer arriving puts it away, so the real
	// one is a right-click away.
	let basicLast = $state<string | null>(null);
	let still = $state(true);

	// Filter
	let file = $state<string | null>(null);
	let filterLast = $state<string | null>(null);
	let filterOpen = $state(false);

	const rowOf = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-file]');
</script>

<svelte:head>
	<title>ContextMenu · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="ContextMenu"
	slug="context-menu"
	description="The Dropdown, opened where you right-click."
>
	<DocSection title="Usage">
		<p class="text-site-body text-muted-foreground">
			Right-click to open it at the pointer. Items, submenus and search work as in the Dropdown.
		</p>
		<ComponentPreview code={basicCode}>
			<!-- svelte-ignore a11y_no_static_element_interactions (the pointer only puts the still away) -->
			<div class="flex w-full max-w-sm flex-col gap-2 pb-10" onpointerenter={() => (still = false)}>
				<div class="relative">
					<ContextMenu>
						<ContextMenuTrigger
							onfocus={() => (still = false)}
							class="grid h-40 select-none place-items-center rounded-lg border border-dashed border-border text-site-body text-muted-foreground"
						>
							Right-click here
						</ContextMenuTrigger>
						<ContextMenuContent class="w-56">
							<MenuItem
								index={0}
								icon={ArrowLeft}
								label="Back"
								onSelect={() => (basicLast = 'Back')}
							/>
							<MenuItem index={1} icon={ArrowRight} label="Forward" disabled />
							<MenuItem
								index={2}
								icon={RotateCw}
								label="Reload"
								onSelect={() => (basicLast = 'Reload')}
							/>
							<DropdownSeparator />
							<DropdownSub>
								<DropdownSubTrigger index={3} icon={Share} label="Share" />
								<DropdownSubContent>
									<MenuItem
										index={0}
										icon={Link}
										label="Copy link"
										onSelect={() => (basicLast = 'Copy link')}
									/>
									<MenuItem
										index={1}
										icon={Mail}
										label="Email"
										onSelect={() => (basicLast = 'Email')}
									/>
								</DropdownSubContent>
							</DropdownSub>
						</ContextMenuContent>
					</ContextMenu>
					{#if still}
						<div
							aria-hidden="true"
							inert
							class="pointer-events-none absolute left-1/2 top-24 z-10 w-56"
							out:presence={{
								exit: { opacity: 0, transition: { duration: 0.1, ease: 'easeOut' } },
							}}
						>
							<Dropdown>
								<MenuItem index={0} icon={ArrowLeft} label="Back" />
								<MenuItem index={1} icon={ArrowRight} label="Forward" disabled />
								<MenuItem index={2} icon={RotateCw} label="Reload" />
								<DropdownSeparator />
								<ShareRowStill />
							</Dropdown>
						</div>
					{/if}
				</div>
				<p class="h-5 text-site-caption text-muted-foreground" aria-live="polite">
					{basicLast ? `Chose ${basicLast}` : ' '}
				</p>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Pick what opens it">
		<p class="text-site-body text-muted-foreground">
			<code>filter</code> picks what opens the menu; the rest, and text fields, keep the browser's.
			Keep the right-clicked row lit with <code>data-open</code>.
		</p>
		<ComponentPreview code={filterCode}>
			<div class="flex w-full max-w-xs flex-col gap-2">
				<ContextMenu onOpenChange={(next) => (filterOpen = next)}>
					<ContextMenuTrigger
						class="flex flex-col gap-1 rounded-lg border border-border p-1"
						filter={(target) => !!target.closest('[data-file]')}
						oncontextmenu={(e) => {
							file = rowOf(e)?.dataset.file ?? null;
						}}
						onkeydown={(e) => {
							const row = rowOf(e);
							if (row) file = row.dataset.file ?? null;
						}}
					>
						{#each FILES as name (name)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div
								data-file={name}
								data-menu-open={filterOpen && file === name ? '' : undefined}
								tabindex="0"
								class="select-none rounded-md px-2 py-1.5 text-site-body outline-none hover:bg-hover focus-visible:bg-hover data-[menu-open]:bg-hover"
							>
								{name}
							</div>
						{/each}
					</ContextMenuTrigger>
					<ContextMenuContent class="w-48">
						<MenuItem
							index={0}
							icon={Pencil}
							label="Rename"
							onSelect={() => (filterLast = `Rename ${file}`)}
						/>
						<MenuItem
							index={1}
							icon={Copy}
							label="Duplicate"
							onSelect={() => (filterLast = `Duplicate ${file}`)}
						/>
						<MenuItem
							index={2}
							icon={Trash2}
							label="Delete"
							onSelect={() => (filterLast = `Delete ${file}`)}
						/>
					</ContextMenuContent>
				</ContextMenu>
				<p class="h-5 text-site-caption text-muted-foreground" aria-live="polite">
					{filterLast ?? ' '}
				</p>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Keyboard">
		<p class="text-site-body text-muted-foreground">
			Shift + F10 or the Menu key opens it on the focused element. Esc closes it and returns focus.
		</p>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable groups={apiReference} />
	</DocSection>
</DocPage>
