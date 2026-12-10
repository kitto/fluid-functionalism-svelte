<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/toolbar-demo.tsx @ d26eb157 (ToolbarRow, SearchField) -->
<script lang="ts">
	import { ListFilter, Plus, Search, SquareKanban, Table2 } from '@lucide/svelte';
	import { SizeProvider, sizeMap, type SizeVariant } from '#lib/size-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
	} from '#lib/components/ui/select/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { InputField, InputGroup } from '#lib/components/ui/input-group/index.js';
	import { cn } from '#lib/utils.js';
	import { SORT_OPTIONS } from './sort-options.js';
	import HeightGuides from './height-guides.svelte';

	let { variant }: { variant: SizeVariant } = $props();

	let view = $state(0);
	let sort = $state('updated');
	// Toolbar search — the real InputGroup field, label hidden for inline use.
	// Hover, focus and sizing all come from the component.
	let query = $state('');
	const compactStep = $derived(variant === 'compact');
	// Control-to-control spacing comes from the ladder: gap is 8px at the
	// default step and 4px at compact — density is spacing as much as height.
	const gap = $derived(sizeMap[variant].gap);
</script>

<SizeProvider size={variant}>
	<div class="flex w-full flex-col items-start gap-3">
		<span class="text-site-caption text-muted-foreground select-none">
			{variant === 'default' ? 'Default · 36px' : 'Compact · 28px'}
		</span>
		<div class="relative w-full">
			<div class={cn('flex w-full flex-wrap items-center sm:pr-[44px]', gap)}>
				<Tabs activeLabel selectedIndex={view} onSelect={(i) => (view = i)}>
					<TabsItem index={0} icon={Table2} label="Table" />
					<TabsItem index={1} icon={SquareKanban} label="Board" />
				</Tabs>
				<div class={cn('ml-auto flex items-center', gap)}>
					<!-- Mobile shows the trimmed toolbar — tabs, filter, primary
					     action; search and sort return at sm. display:contents keeps
					     the row's gap running through the wrapper at sm+. -->
					<div class="hidden sm:contents">
						<InputGroup class="w-24">
							<InputField
								index={0}
								label="Search"
								labelHidden
								icon={Search}
								placeholder="Search…"
								bind:value={query}
							/>
						</InputGroup>
						<Select value={sort} onValueChange={(v) => (sort = v as string)}>
							<SelectTrigger placeholder="Sort by" class="min-w-36 w-36" />
							<SelectContent>
								{#each SORT_OPTIONS as o, i (o.value)}
									<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
								{/each}
							</SelectContent>
						</Select>
					</div>
					<Button
						variant="tertiary"
						size={compactStep ? 'icon-compact' : 'icon'}
						aria-label="Filter"
					>
						<ListFilter />
					</Button>
					<Button leadingIcon={Plus}>New</Button>
				</div>
			</div>
			<HeightGuides height={compactStep ? 28 : 36} />
		</div>
	</div>
</SizeProvider>
