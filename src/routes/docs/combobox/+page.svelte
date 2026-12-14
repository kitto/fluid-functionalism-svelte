<!-- Ported from mickadesign/fluid-functionalism app/docs/combobox/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section is not ported
	// (playgrounds are out of v1).
	import { useIcon, type IconComponent } from '#lib/icon-context/index.js';
	import {
		Combobox,
		ComboboxInput,
		ComboboxChips,
		ComboboxContent,
		ComboboxList,
		ComboboxItem,
		ComboboxEmpty,
		type ComboboxItemData,
	} from '#lib/components/ui/combobox/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		COMBOBOX_COMPONENTS,
		COMBOBOX_DEFAULT_VALUES,
		comboboxItemFromQuery,
	} from '#lib/docs/combobox-options.js';
	import {
		comboboxProps,
		inputProps,
		chipsProps,
		contentProps,
		listProps,
		emptyProps,
		itemProps,
	} from '#lib/docs/api/combobox.js';
	import {
		basicCode,
		iconsCode,
		multipleCode,
		creatableCode,
		hideSelectedCode,
		variantsCode,
		longListCode,
		statesCode,
	} from './code.js';

	// -------------------------------------------------------------------------
	// Demo data
	// -------------------------------------------------------------------------

	const FRAMEWORKS = [
		{ value: 'next', label: 'Next.js' },
		{ value: 'sveltekit', label: 'SvelteKit' },
		{ value: 'nuxt', label: 'Nuxt' },
		{ value: 'remix', label: 'Remix' },
		{ value: 'astro', label: 'Astro' },
		{ value: 'solid', label: 'SolidStart' },
		{ value: 'qwik', label: 'Qwik City' },
	];

	const TIMEZONES = [
		'(UTC−12) Baker Island',
		'(UTC−10) Honolulu',
		'(UTC−9) Anchorage',
		'(UTC−8) Los Angeles',
		'(UTC−7) Denver',
		'(UTC−6) Mexico City',
		'(UTC−5) New York',
		'(UTC−4) Santiago',
		'(UTC−3) São Paulo',
		'(UTC−2) South Georgia',
		'(UTC−1) Azores',
		'(UTC+0) London',
		'(UTC+1) Paris',
		'(UTC+2) Cairo',
		'(UTC+3) Moscow',
		'(UTC+4) Dubai',
		'(UTC+5) Karachi',
		'(UTC+5:30) Mumbai',
		'(UTC+6) Dhaka',
		'(UTC+7) Bangkok',
		'(UTC+8) Singapore',
		'(UTC+9) Tokyo',
		'(UTC+10) Sydney',
		'(UTC+11) Nouméa',
		'(UTC+12) Auckland',
	];

	const SearchIcon = useIcon('search');
	const Globe = useIcon('globe');
	const Users = useIcon('users');
	const Star = useIcon('star');
	const Clock = useIcon('clock');
	const Lock = useIcon('lock');
	const Mail = useIcon('mail');

	const views: { value: string; label: string; icon: IconComponent }[] = $derived([
		{ value: 'shared', label: 'Shared with me', icon: Users() },
		{ value: 'starred', label: 'Starred', icon: Star() },
		{ value: 'recent', label: 'Recent', icon: Clock() },
		{ value: 'private', label: 'Private', icon: Lock() },
		{ value: 'inbox', label: 'Inbox', icon: Mail() },
	]);

	let framework = $state('');
	let view = $state('');
	let bordered = $state('');
	let borderless = $state('');
	let timezone = $state('');
	let errored = $state('');
	let stack = $state<string[]>(['next', 'astro']);
	let components = $state.raw<readonly { value: string; label: string }[]>(COMBOBOX_COMPONENTS);
	let picked = $state<string[]>(COMBOBOX_DEFAULT_VALUES);
	let remaining = $state<string[]>(COMBOBOX_DEFAULT_VALUES);
</script>

{#snippet frameworkRows(item: ComboboxItemData)}
	{@const value = typeof item === 'string' ? item : item.value}
	{@const label = typeof item === 'string' ? item : item.label}
	<ComboboxItem {value}>{label}</ComboboxItem>
{/snippet}

<svelte:head>
	<title>Combobox · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage title="Combobox" slug="combobox" description="Type to filter a list. 1 pick, or chips.">
	<DocSection title="Basic">
		<p class="text-site-body text-muted-foreground">
			Items are data on the root, <code>ComboboxList</code> renders a row per match. Type, then press
			Enter to pick the highlighted row.
		</p>
		<ComponentPreview code={basicCode}>
			<Combobox items={FRAMEWORKS} bind:value={framework}>
				<ComboboxInput placeholder="Select a framework…" />
				<ComboboxContent>
					<ComboboxEmpty>No framework found.</ComboboxEmpty>
					<ComboboxList children={frameworkRows} />
				</ComboboxContent>
			</Combobox>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With icons">
		<ComponentPreview code={iconsCode}>
			<Combobox items={views} bind:value={view}>
				<ComboboxInput icon={SearchIcon()} placeholder="Jump to view…" />
				<ComboboxContent>
					<ComboboxEmpty>No view matches.</ComboboxEmpty>
					<ComboboxList>
						{#snippet children(item)}
							{@const v = item as (typeof views)[number]}
							<ComboboxItem value={v.value} icon={v.icon}>{v.label}</ComboboxItem>
						{/snippet}
					</ComboboxList>
				</ComboboxContent>
			</Combobox>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Multiple selection">
		<p class="text-site-body text-muted-foreground">
			<code>multiple</code> plus <code>ComboboxChips</code>: 1 chip per pick, touching picks share
			one background. Press Backspace in an empty field to drop the last chip.
		</p>
		<ComponentPreview code={multipleCode} minHeightClass="min-h-[160px]">
			<Combobox multiple items={FRAMEWORKS} bind:value={stack}>
				<ComboboxChips placeholder="Add frameworks…" class="w-[360px] max-w-full" />
				<ComboboxContent>
					<ComboboxEmpty>No framework found.</ComboboxEmpty>
					<ComboboxList children={frameworkRows} />
				</ComboboxContent>
			</Combobox>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Create from the query">
		<p class="text-site-body text-muted-foreground">
			<code>onCreate</code> adds a last row whenever the query matches no label exactly. Type a component
			that is not there, then press Enter.
		</p>
		<ComponentPreview code={creatableCode} minHeightClass="min-h-[160px]">
			<Combobox
				multiple
				items={components}
				bind:value={picked}
				onCreate={(query) => {
					const item = comboboxItemFromQuery(query);
					components = [...components, item];
					return item;
				}}
			>
				<ComboboxChips placeholder="Add components…" class="w-[360px] max-w-full" />
				<ComboboxContent>
					<ComboboxEmpty>No component found.</ComboboxEmpty>
					<ComboboxList children={frameworkRows} />
				</ComboboxContent>
			</Combobox>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Hide picked rows">
		<p class="text-site-body text-muted-foreground">
			<code>hideSelected</code> takes a pick out of the list, so it reads as what is left to add. Remove
			a chip to bring its row back.
		</p>
		<ComponentPreview code={hideSelectedCode} minHeightClass="min-h-[160px]">
			<Combobox multiple hideSelected items={COMBOBOX_COMPONENTS} bind:value={remaining}>
				<ComboboxChips placeholder="Add components…" class="w-[360px] max-w-full" />
				<ComboboxContent>
					<ComboboxEmpty allSelected="Every component is added.">No component found.</ComboboxEmpty>
					<ComboboxList children={frameworkRows} />
				</ComboboxContent>
			</Combobox>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Variants">
		<ComponentPreview code={variantsCode}>
			<div class="flex flex-wrap items-center gap-3">
				<Combobox items={FRAMEWORKS} bind:value={bordered}>
					<ComboboxInput variant="bordered" placeholder="Bordered" />
					<ComboboxContent>
						<ComboboxEmpty>No framework found.</ComboboxEmpty>
						<ComboboxList children={frameworkRows} />
					</ComboboxContent>
				</Combobox>
				<Combobox items={FRAMEWORKS} bind:value={borderless}>
					<ComboboxInput variant="borderless" placeholder="Borderless" />
					<ComboboxContent>
						<ComboboxEmpty>No framework found.</ComboboxEmpty>
						<ComboboxList children={frameworkRows} />
					</ComboboxContent>
				</Combobox>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Long list">
		<p class="text-site-body text-muted-foreground">
			String items are their own value and label. The list scrolls past 300px.
		</p>
		<ComponentPreview code={longListCode} minHeightClass="min-h-[160px]">
			<Combobox items={TIMEZONES} bind:value={timezone}>
				<ComboboxInput icon={Globe()} placeholder="Search timezones…" class="w-[280px]" />
				<ComboboxContent>
					<ComboboxEmpty>No timezone matches.</ComboboxEmpty>
					<ComboboxList children={frameworkRows} />
				</ComboboxContent>
			</Combobox>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Error & disabled">
		<ComponentPreview code={statesCode}>
			<div class="flex flex-wrap items-start gap-3">
				<Combobox items={FRAMEWORKS} bind:value={errored}>
					<ComboboxInput placeholder="Select a framework…" error="Pick a framework to continue." />
					<ComboboxContent>
						<ComboboxEmpty>No framework found.</ComboboxEmpty>
						<ComboboxList children={frameworkRows} />
					</ComboboxContent>
				</Combobox>
				<Combobox items={FRAMEWORKS} disabled>
					<ComboboxInput placeholder="Disabled" />
					<ComboboxContent>
						<ComboboxList children={frameworkRows} />
					</ComboboxContent>
				</Combobox>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Combobox">
		<PropsTable props={comboboxProps} />
	</DocSection>

	<DocSection title="API Reference — ComboboxInput">
		<PropsTable props={inputProps} />
	</DocSection>

	<DocSection title="API Reference — ComboboxChips">
		<PropsTable props={chipsProps} />
	</DocSection>

	<DocSection title="API Reference — ComboboxContent">
		<PropsTable props={contentProps} />
	</DocSection>

	<DocSection title="API Reference — ComboboxList">
		<PropsTable props={listProps} />
	</DocSection>

	<DocSection title="API Reference — ComboboxItem">
		<PropsTable props={itemProps} />
	</DocSection>

	<DocSection title="API Reference — ComboboxEmpty">
		<PropsTable props={emptyProps} />
	</DocSection>
</DocPage>
