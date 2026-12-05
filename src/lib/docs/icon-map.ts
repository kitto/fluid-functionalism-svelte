// Ported from mickadesign/fluid-functionalism lib/docs/icon-map.tsx @ 6c7bfa59

// Docs-site icon playground data: the multi-library icon map behind the
// "press I to cycle icon library" switcher. Lucide is the default set that
// ships with icon-context; the other four ship as their own registry libs
// (icons-tabler, icons-phosphor, icons-hugeicons, icons-untitledui), which
// is also how the starter installs the library a visitor picked.
// Svelte: Untitled UI's icons stay out of this port, so three libraries join Lucide.
// Upstream's site opens on Untitled UI, whose adapter hands its glyphs the stroke width a
// component passes and none otherwise, so an icon drawn without one has SVG's 1px stroke.
// This site opens on Lucide, so its Lucide entry draws the same way (`siteLucide`), to look
// like upstream's site; the registry's defaultIcons keep Lucide's own 2px.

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

/** Lucide's glyphs with upstream's default stroke: the width a component passes, else 1. */
function thin(Icon: IconComponent): IconComponent {
	return function SiteLucideIcon(internals, props) {
		return Icon(internals, {
			get size() {
				return props.size;
			},
			get strokeWidth() {
				return props.strokeWidth ?? 1;
			},
			get class() {
				return props.class;
			},
			get 'aria-hidden'() {
				return props['aria-hidden'];
			},
		});
	};
}

const siteLucide = Object.fromEntries(
	Object.entries(defaultIcons).map(([name, Icon]) => [name, thin(Icon)]),
) as Record<IconName, IconComponent>;

// ── Unified Map ─────────────────────────────────────────────

export const iconMap: Record<IconLibrary, Record<IconName, IconComponent>> = {
	lucide: siteLucide,
	tabler: tablerIcons,
	phosphor: phosphorIcons,
	hugeicons: hugeiconsIcons,
};
