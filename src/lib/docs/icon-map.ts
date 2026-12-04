// Ported from mickadesign/fluid-functionalism lib/docs/icon-map.tsx @ 6c7bfa59

// Docs-site icon playground data: the multi-library icon map behind the
// "press I to cycle icon library" switcher. Lucide is the default set that
// ships with icon-context; the other four ship as their own registry libs
// (icons-tabler, icons-phosphor, icons-hugeicons, icons-untitledui), which
// is also how the starter installs the library a visitor picked.
// Svelte: Untitled UI's icons stay out of this port, so three libraries join Lucide.

import { defaultIcons, type IconComponent, type IconName } from '#lib/icon-context/index.js';
import { tablerIcons } from '#lib/icons-tabler/index.js';
import { phosphorIcons } from '#lib/icons-phosphor/index.js';
import { hugeiconsIcons } from '#lib/icons-hugeicons/index.js';

export type IconLibrary = 'lucide' | 'tabler' | 'phosphor' | 'hugeicons';

export const iconLibraryOrder: IconLibrary[] = ['lucide', 'tabler', 'phosphor', 'hugeicons'];

export const iconLibraryLabels: Record<IconLibrary, string> = {
	lucide: 'Lucide',
	tabler: 'Tabler',
	phosphor: 'Phosphor',
	hugeicons: 'HugeIcons',
};

// ── Unified Map ─────────────────────────────────────────────

export const iconMap: Record<IconLibrary, Record<IconName, IconComponent>> = {
	lucide: defaultIcons,
	tabler: tablerIcons,
	phosphor: phosphorIcons,
	hugeicons: hugeiconsIcons,
};
