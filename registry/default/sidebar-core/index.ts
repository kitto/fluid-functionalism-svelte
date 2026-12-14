// Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ d26eb157 (exports)
// Svelte: `resolveSlotTemplate` has no counterpart (a part's `render` is a tag name or a snippet,
// never an element to clone); SlotElement takes `render` itself. See DIVERGENCES.md.
export { default as SidebarProvider } from './sidebar-provider.svelte';
export { default as SidebarShell } from './sidebar-shell.svelte';
export { default as SidebarTrigger } from './sidebar-trigger.svelte';
export { default as SidebarRail } from './sidebar-rail.svelte';
export { default as SidebarInset } from './sidebar-inset.svelte';
export { default as SidebarInput } from './sidebar-input.svelte';
export { default as SidebarHeader } from './sidebar-header.svelte';
export { default as SidebarFooter } from './sidebar-footer.svelte';
export { default as SidebarSeparator } from './sidebar-separator.svelte';
export { default as SidebarGroup } from './sidebar-group.svelte';
export { default as SidebarGroupLabel } from './sidebar-group-label.svelte';
export { default as SidebarGroupAction } from './sidebar-group-action.svelte';
export { default as SidebarGroupActions } from './sidebar-group-actions.svelte';
export { default as SidebarGroupContent } from './sidebar-group-content.svelte';
export { default as SlotElement } from './slot-element.svelte';
export {
	SIDEBAR_COOKIE_NAME,
	SIDEBAR_COOKIE_MAX_AGE,
	SIDEBAR_WIDTH,
	SIDEBAR_WIDTH_MOBILE,
	SIDEBAR_KEYBOARD_SHORTCUT,
	SIDEBAR_KEYBOARD_SHORTCUT_RIGHT,
	SIDEBAR_MIN_WIDTH,
	SIDEBAR_MAX_WIDTH,
	SIDEBAR_COLLAPSE_SLOP,
	useSidebar,
	useTriggerOpen,
	chain,
	useSnippetText,
} from './sidebar-core.svelte.js';
export type {
	SidebarContextValue,
	SidebarProviderProps,
	SidebarShellProps,
	SidebarTriggerProps,
	SidebarRailProps,
	SidebarInsetProps,
	SidebarInputProps,
	SidebarSectionProps,
	SidebarGroupProps,
	SidebarGroupLabelProps,
	SidebarGroupActionProps,
	SidebarGroupActionsProps,
	SidebarSide,
	SidebarVariant,
	SidebarCollapsible,
	SlotRender,
	SlotRenderProps,
} from './sidebar-core.svelte.js';
