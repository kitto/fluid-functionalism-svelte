// Ported from mickadesign/fluid-functionalism registry/base/sidebar.tsx @ 6c7bfa59 (exports)
export { default as Sidebar } from './sidebar.svelte';
export { default as SidebarContent } from './sidebar-content.svelte';
export type { SidebarProps, SidebarContentProps } from './sidebar.js';

// Re-export the flavor-neutral parts so `sidebar` is a one-stop import.
export {
	SidebarProvider,
	useSidebar,
	SidebarTrigger,
	SidebarRail,
	SidebarInset,
	SidebarInput,
	SidebarHeader,
	SidebarFooter,
	SidebarSeparator,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarGroupAction,
	SidebarGroupActions,
	SidebarGroupContent,
	SIDEBAR_COOKIE_NAME,
	SIDEBAR_COOKIE_MAX_AGE,
	SIDEBAR_WIDTH,
	SIDEBAR_WIDTH_MOBILE,
	SIDEBAR_KEYBOARD_SHORTCUT,
	SIDEBAR_KEYBOARD_SHORTCUT_RIGHT,
	SIDEBAR_MIN_WIDTH,
	SIDEBAR_MAX_WIDTH,
} from '#lib/components/ui/sidebar-core/index.js';
export type {
	SidebarContextValue,
	SidebarProviderProps,
	SidebarTriggerProps,
	SidebarRailProps,
	SidebarInsetProps,
	SidebarInputProps,
	SidebarSectionProps,
	SidebarGroupLabelProps,
	SidebarGroupActionProps,
	SidebarSide,
	SidebarVariant,
	SidebarCollapsible,
} from '#lib/components/ui/sidebar-core/index.js';
export {
	SidebarMenu,
	SidebarMenuItem,
	SidebarMenuButton,
	SidebarMenuAction,
	SidebarMenuActions,
	SidebarMenuBadge,
	SidebarMenuSkeleton,
	SidebarMenuSub,
	SidebarMenuSubItem,
	SidebarMenuSubButton,
	sidebarMenuButtonVariants,
} from '#lib/components/ui/sidebar-menu/index.js';
export type {
	SidebarMenuProps,
	SidebarMenuItemProps,
	SidebarMenuButtonProps,
	SidebarMenuActionProps,
	SidebarMenuBadgeProps,
	SidebarMenuSkeletonProps,
	SidebarMenuSubProps,
	SidebarMenuSubItemProps,
	SidebarMenuSubButtonProps,
} from '#lib/components/ui/sidebar-menu/index.js';
