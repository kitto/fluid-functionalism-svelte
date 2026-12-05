// Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/search-field.tsx @ 033f95e7 (props)
import type { SidebarInputProps } from '#lib/components/ui/sidebar/index.js';

export interface SidebarSearchFieldProps extends Omit<SidebarInputProps, 'class'> {
	/** Keystroke shown in the trailing chip. Pass null to drop the chip. */
	shortcut?: string | null;
}
