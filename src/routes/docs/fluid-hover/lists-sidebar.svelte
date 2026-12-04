<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ 6c7bfa59 (ListsSidebar) -->
<script lang="ts">
	// A sidebar with the three cases a real nav has: a parent with children, a
	// disabled row, and a second group behind a divider. One SidebarMenu is one
	// list: the highlight glides into the children and skips the disabled row.
	// The second group is its own list: the highlight stops at the divider and a
	// new one starts on the other side.
	import {
		SidebarProvider,
		Sidebar,
		SidebarContent,
		SidebarGroup,
		SidebarGroupLabel,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuSub,
		SidebarMenuSubItem,
		SidebarMenuSubButton,
		SidebarSeparator,
	} from '#lib/components/ui/sidebar/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { spring } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';

	const icons = useIcons();
	let open = $state(true);
	let current = $state('Today');
	const ChevronRight = $derived(icons['chevron-right']);
</script>

{#snippet row(label: string, icon: keyof typeof icons)}
	<SidebarMenuItem>
		<SidebarMenuButton
			icon={icons[icon]}
			isActive={current === label}
			onclick={() => (current = label)}
		>
			{label}
		</SidebarMenuButton>
	</SidebarMenuItem>
{/snippet}

<SidebarProvider persist={false} shortcut={null} width="100%" class="h-full min-h-0">
	<Sidebar collapsible="none" bordered={false} class="h-full">
		<SidebarContent class="pt-1">
			<SidebarGroup>
				<SidebarGroupLabel>Workspace</SidebarGroupLabel>
				<SidebarMenu>
					<SidebarMenuItem>
						<!-- The parent only expands and collapses; the chevron rides
						     the label's trailing edge and turns 90° while open.
						     Svelte: the text goes in `label` when an element follows it. -->
						<SidebarMenuButton
							class="group/parent-row"
							icon={icons['message-circle']}
							aria-expanded={open}
							onclick={() => (open = !open)}
							style="--row-gutter: var(--row-gutter-hover)"
							label="Chat"
						>
							<span class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center">
								<span
									class="inline-flex"
									{@attach motion(() => ({
										animate: { rotate: open ? 90 : 0 },
										transition: spring.fast,
									}))}
								>
									<ChevronRight
										size={16}
										strokeWidth={1.5}
										class="text-muted-foreground transition-opacity duration-80 {open
											? 'opacity-0 group-hover/parent-row:opacity-100 group-focus-within/parent-row:opacity-100'
											: 'opacity-100'}"
									/>
								</span>
							</span>
						</SidebarMenuButton>
						<SidebarMenuSub {open}>
							{#each ['Today', 'Yesterday'] as label (label)}
								<SidebarMenuSubItem>
									<SidebarMenuSubButton
										href="#"
										isActive={current === label}
										onclick={(event: MouseEvent) => {
											event.preventDefault();
											current = label;
										}}
									>
										{label}
									</SidebarMenuSubButton>
								</SidebarMenuSubItem>
							{/each}
						</SidebarMenuSub>
					</SidebarMenuItem>
					{@render row('Agents', 'brain')}
					<SidebarMenuItem>
						<SidebarMenuButton icon={icons['square-library']} disabled>Knowledge</SidebarMenuButton>
					</SidebarMenuItem>
					{@render row('Runs', 'play')}
				</SidebarMenu>
			</SidebarGroup>
			<SidebarSeparator />
			<SidebarGroup>
				<SidebarGroupLabel>Account</SidebarGroupLabel>
				<SidebarMenu>
					{@render row('Profile', 'user')}
					{@render row('Log out', 'arrow-left')}
				</SidebarMenu>
			</SidebarGroup>
		</SidebarContent>
	</Sidebar>
</SidebarProvider>
