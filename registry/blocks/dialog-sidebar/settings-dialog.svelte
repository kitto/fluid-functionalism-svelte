<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ d26eb157 (SettingsDialog) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// A settings dialog: the `xl` Dialog as a canvas, a non-collapsing Sidebar
	// of sections down its left edge, and a scrolling panel for the section's
	// controls. The sidebar is the same composable Sidebar the app shell uses —
	// it just lives in a bounded frame: `collapsible="none"` drops the rail and
	// the drawer, the provider is told not to persist or listen for the
	// shortcut, and `h-full` pins both to the dialog's fixed height.
	//
	// Below the `sm` breakpoint the column would leave no room for the panel,
	// so it hides and a Select at the top of the panel takes over navigation.
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import {
		Dialog,
		DialogContent,
		DialogTitle,
		DialogDescription,
	} from '#lib/components/ui/dialog/index.js';
	import {
		SidebarProvider,
		Sidebar,
		SidebarHeader,
		SidebarContent,
		SidebarGroup,
		SidebarGroupLabel,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
	} from '#lib/components/ui/sidebar/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { SECTIONS, type SettingsDialogProps } from './settings-dialog.js';
	import GeneralPanel from './general-panel.svelte';
	import NotificationsPanel from './notifications-panel.svelte';
	import AppearancePanel from './appearance-panel.svelte';
	import SecurityPanel from './security-panel.svelte';
	import MembersPanel from './members-panel.svelte';

	let {
		open,
		defaultOpen,
		onOpenChange,
		defaultSection = 'general',
	}: SettingsDialogProps = $props();

	const icons = useIcons();
	let section = $state(untrack(() => defaultSection));
	const current = $derived(SECTIONS.find((s) => s.id === section) ?? SECTIONS[0]);
</script>

<Dialog {open} {defaultOpen} {onOpenChange}>
	<!-- The dialog's padding and centering give way to the two-column
	     shell; the height is fixed so the panel scrolls inside it. -->
	<DialogContent size="xl" class="flex h-[min(640px,calc(100dvh-4rem))] overflow-hidden p-0">
		<SidebarProvider persist={false} shortcut={null} width="13rem" class="h-full min-h-0">
			<Sidebar collapsible="none" class="hidden h-full sm:flex bg-[rgb(var(--overlay)/0.03)]">
				<SidebarHeader class="px-4 pt-5 pb-2">
					<!-- Headings here are labels, not a headline: the dialog's own
					     title weight would out-shout the nav beneath it. -->
					<DialogTitle style="font-variation-settings: {fontWeights.normal}">Settings</DialogTitle>
					<DialogDescription class="sr-only">Workspace and account settings.</DialogDescription>
				</SidebarHeader>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupLabel>Workspace</SidebarGroupLabel>
						<!-- Rows are the whole surface here; keyboard focus moves the
						     highlight instead of drawing a ring. -->
						<SidebarMenu focusRing={false}>
							{#each SECTIONS as s (s.id)}
								<SidebarMenuItem>
									<SidebarMenuButton
										icon={icons[s.icon]}
										isActive={s.id === section}
										onclick={() => (section = s.id)}
									>
										{s.label}
									</SidebarMenuButton>
								</SidebarMenuItem>
							{/each}
						</SidebarMenu>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>

			<div class="flex min-w-0 flex-1 flex-col">
				<!-- Panel header — pr-12 keeps clear of the dialog's ✕. -->
				<div class="flex shrink-0 flex-col gap-1 px-6 pt-5 pb-4 pr-12">
					<div class="sm:hidden">
						<!-- The dialog's one DialogTitle lives in the sidebar header
						     (a referenced title names the dialog even while hidden);
						     this is the visible heading for narrow screens. -->
						<h2
							class="mb-3 text-[length:var(--fs-title,16px)] leading-[var(--lh-title,22px)] text-foreground"
							style:font-variation-settings={fontWeights.normal}
						>
							Settings
						</h2>
						<Select bind:value={section}>
							<SelectTrigger placeholder="Section" />
							<SelectContent>
								{#each SECTIONS as s, i (s.id)}
									<SelectItem index={i} value={s.id} icon={icons[s.icon]}>{s.label}</SelectItem>
								{/each}
							</SelectContent>
						</Select>
					</div>
					<h3
						class="hidden text-[length:var(--fs-title,16px)] leading-[var(--lh-title,22px)] text-foreground sm:block"
						style:font-variation-settings={fontWeights.normal}
					>
						{current.label}
					</h3>
					<p
						class="hidden text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] text-muted-foreground sm:block"
					>
						{current.description}
					</p>
				</div>
				<ScrollArea class="min-h-0 flex-1">
					<div class="flex flex-col gap-6 px-6 pb-6">
						{#if current.id === 'notifications'}
							<NotificationsPanel />
						{:else if current.id === 'appearance'}
							<AppearancePanel />
						{:else if current.id === 'security'}
							<SecurityPanel />
						{:else if current.id === 'members'}
							<MembersPanel />
						{:else}
							<GeneralPanel />
						{/if}
					</div>
				</ScrollArea>
			</div>
		</SidebarProvider>
	</DialogContent>
</Dialog>
