// Ported from mickadesign/fluid-functionalism registry/base/button.tsx @ 1f716642
// Svelte: the component is `button.svelte`; this file keeps the variants and the types.
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
import { cva, type VariantProps } from 'class-variance-authority';
import type { IconComponent } from '#lib/icon-context/index.js';

const buttonVariants = cva(
	[
		// whitespace-nowrap: a label never breaks onto 2 lines. It also makes
		// the label the button's narrowest width, so a tight row moves the
		// button (or overflows) instead of squeezing it.
		'group relative isolate inline-flex items-center justify-center outline-none cursor-pointer select-none whitespace-nowrap',
		'transition-colors duration-80',
		// A loading button is disabled too, but stays at full strength: aria-busy
		// marks it as working, not unavailable.
		'disabled:not-aria-busy:opacity-50 disabled:pointer-events-none',
		'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
	],
	{
		variants: {
			variant: {
				primary: 'text-background',
				secondary: 'text-foreground',
				tertiary: 'text-foreground',
				ghost: 'text-muted-foreground hover:text-foreground',
				// Tailwind reds, with their values as fallbacks for projects that
				// haven't emitted them. A red-500 wash in both themes under a
				// red-700 label (light) or a red-400 label (dark).
				destructive:
					'[--btn-red:var(--color-red-500,oklch(63.7%_0.237_25.331))] text-[color:light-dark(var(--color-red-700,oklch(50.5%_0.213_27.518)),var(--color-red-400,oklch(70.4%_0.191_22.216)))]',
			},
			// The two-step size ladder shared by every control — see /docs/sizes.
			// default = 36px control height, compact = 28px for dense surfaces.
			size: {
				default: 'h-9 px-4 text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] gap-1.5',
				compact:
					'h-7 px-3 text-[length:var(--fs-body-compact,12px)] leading-[var(--lh-body-compact,18px)] gap-1',
				icon: 'h-9 w-9 p-0 [&_svg]:h-4 [&_svg]:w-4',
				'icon-compact': 'h-7 w-7 p-0 [&_svg]:h-3.5 [&_svg]:w-3.5',
			},
			iconLeft: { true: '' },
			iconRight: { true: '' },
		},
		// An icon sits 4px closer to its edge than text does: 12px default and
		// 8px compact, against the 16px / 12px base padding.
		compoundVariants: [
			{ size: 'compact', iconLeft: true, className: 'pl-2' },
			{ size: 'default', iconLeft: true, className: 'pl-3' },
			{ size: 'compact', iconRight: true, className: 'pr-2' },
			{ size: 'default', iconRight: true, className: 'pr-3' },
		],
		defaultVariants: {
			variant: 'primary',
			size: 'default',
		},
	},
);

type ButtonSizeCanonical = 'default' | 'compact' | 'icon' | 'icon-compact';

/** Public size values: the canonical two-size scale plus the pre-sizes-system
 *  aliases, kept so existing call sites keep compiling. Aliases resolve onto
 *  the canonical ladder (sm → compact; md/lg → default). */
type ButtonSize = ButtonSizeCanonical | 'sm' | 'md' | 'lg' | 'icon-sm' | 'icon-lg';

const legacySizeAliases: Partial<Record<ButtonSize, ButtonSizeCanonical>> = {
	sm: 'compact',
	md: 'default',
	lg: 'default',
	'icon-sm': 'icon-compact',
	'icon-lg': 'icon',
};

/** Svelte: `asChild` is not offered (a component cannot clone its children); `render` takes a
 *  tag name or a snippet instead. See DIVERGENCES.md. */
type ButtonProps = Omit<HTMLButtonAttributes, 'children'> &
	/** Svelte: a link's attributes, for `render="a"` (upstream puts them on the render element). */
	Pick<
		HTMLAnchorAttributes,
		'href' | 'target' | 'rel' | 'download' | 'hreflang' | 'referrerpolicy'
	> &
	Omit<VariantProps<typeof buttonVariants>, 'size'> & {
		/** Omitted, the button follows the surrounding SizeProvider (default 36px,
		 *  compact 28px). Legacy sm/md/lg values still resolve. */
		size?: ButtonSize;
		/** Base UI's way to render as another element: a tag name (`render="a"`,
		 *  with its attributes on the button) or a snippet that spreads the props it
		 *  receives onto its element and renders `children` (the button's internals)
		 *  inside. The button's own children stay the label. */
		render?: string | Snippet<[ButtonRenderProps]>;
		/** Accepted for Base UI parity and ignored: the button already knows
		 *  whether it renders a native button. */
		nativeButton?: boolean;
		loading?: boolean;
		leadingIcon?: IconComponent;
		trailingIcon?: IconComponent;
		/** A keyboard shortcut shown at the right end as key caps ("⌘↵",
		 *  ["Ctrl", "Enter"]), spaced like a trailing icon. Shows only: bind the
		 *  keys yourself. */
		shortcut?: string | readonly string[];
		/** Force the visual pressed/held state. Useful when the button drives an
		 *  external open piece of UI (a popover, dropdown, etc.) so it reads as
		 *  engaged while the menu is showing. */
		active?: boolean;
		children?: Snippet;
		ref?: HTMLElement | null;
	};

/** What a `render` snippet receives: spread it onto the element, and render
 *  `children` inside. */
type ButtonRenderProps = Record<string, unknown> & { class: string; children: Snippet };

/* Press effect: the surface layer sits 1px inside the button and a
   same-color box-shadow spread fills it back out to the full bounds.
   Pressing collapses the spread, shrinking the surface by exactly 1px per
   side at any width — a scale would warp (2% of a 400px button is 8px
   sideways but under 1px vertically). Primary's fills are opaque
   color-mix()es. Secondary's are see-through (--tint), so it takes on the
   surface or tinted banner under it; its fill and spread ring still never
   double up, since an outer shadow renders only outside the surface box. */
const bgVariants: Record<string, string> = {
	primary:
		'[--btn-bg:var(--foreground)] group-hover:[--btn-bg:color-mix(in_oklab,var(--foreground)_90%,var(--background))] group-active:[--btn-bg:color-mix(in_oklab,var(--foreground)_80%,var(--background))] bg-[var(--btn-bg)] shadow-[0_0_0_1px_var(--btn-bg)] group-active:shadow-[0_0_0_0px_var(--btn-bg)]',
	secondary:
		'[--btn-bg:var(--tint)] group-hover:[--btn-bg:var(--tint-hover)] group-active:[--btn-bg:var(--tint)] bg-[var(--btn-bg)] shadow-[0_0_0_1px_var(--btn-bg)] group-active:shadow-[0_0_0_0px_var(--btn-bg)]',
	// The border ring is an outer 1px shadow at rest that hands off to an
	// inset 1px shadow when pressed, so the ring moves inward with the
	// surface. The translucent fill only ever reaches the ring's inner edge
	// (exactly the surface box), so it needs no spread of its own.
	tertiary:
		'bg-transparent shadow-[0_0_0_1px_var(--border),inset_0_0_0_0px_var(--border)] group-hover:bg-hover group-active:bg-active group-active:shadow-[0_0_0_0px_var(--border),inset_0_0_0_1px_var(--border)]',
	// Translucent fill + same-color spread never double up: outer shadows
	// render only outside the surface box.
	ghost:
		'bg-transparent shadow-[0_0_0_1px_transparent] group-hover:bg-hover group-hover:shadow-[0_0_0_1px_var(--hover)] group-active:bg-active group-active:shadow-[0_0_0_0px_var(--active)]',
	// shadcn's destructive, a red wash under red text, a step stronger:
	// 15% at rest and 25% on hover, 20/30 in dark mode. Pressing returns
	// to the rest wash, as secondary does.
	destructive:
		'[--btn-bg:light-dark(color-mix(in_oklab,var(--btn-red)_15%,transparent),color-mix(in_oklab,var(--btn-red)_20%,transparent))] group-hover:[--btn-bg:light-dark(color-mix(in_oklab,var(--btn-red)_25%,transparent),color-mix(in_oklab,var(--btn-red)_30%,transparent))] group-active:[--btn-bg:light-dark(color-mix(in_oklab,var(--btn-red)_15%,transparent),color-mix(in_oklab,var(--btn-red)_20%,transparent))] bg-[var(--btn-bg)] shadow-[0_0_0_1px_var(--btn-bg)] group-active:shadow-[0_0_0_0px_var(--btn-bg)]',
};

/* A loading button's fill: each variant above minus its group-hover: and
   group-active: overrides, so it holds the rest colors while the pointer is
   still over the button that was just clicked. */
const loadingBgVariants: Record<string, string> = Object.fromEntries(
	Object.entries(bgVariants).map(([variant, classes]) => [
		variant,
		classes
			.split(' ')
			.filter((c) => !c.startsWith('group-hover:') && !c.startsWith('group-active:'))
			.join(' '),
	]),
);

/* Forced-active (`active` prop): pressed colors at full size; the
   geometric press-collapse still reacts on top. */
const activeBgVariants: Record<string, string> = {
	primary:
		'[--btn-bg:color-mix(in_oklab,var(--foreground)_80%,var(--background))] bg-[var(--btn-bg)] shadow-[0_0_0_1px_var(--btn-bg)] group-active:shadow-[0_0_0_0px_var(--btn-bg)]',
	secondary:
		'[--btn-bg:var(--tint)] bg-[var(--btn-bg)] shadow-[0_0_0_1px_var(--btn-bg)] group-active:shadow-[0_0_0_0px_var(--btn-bg)]',
	tertiary:
		'bg-active shadow-[0_0_0_1px_var(--border),inset_0_0_0_0px_var(--border)] group-active:shadow-[0_0_0_0px_var(--border),inset_0_0_0_1px_var(--border)]',
	ghost: 'bg-active shadow-[0_0_0_1px_var(--active)] group-active:shadow-[0_0_0_0px_var(--active)]',
	destructive:
		'[--btn-bg:light-dark(color-mix(in_oklab,var(--btn-red)_25%,transparent),color-mix(in_oklab,var(--btn-red)_30%,transparent))] bg-[var(--btn-bg)] shadow-[0_0_0_1px_var(--btn-bg)] group-active:shadow-[0_0_0_0px_var(--btn-bg)]',
};

export { buttonVariants, bgVariants, loadingBgVariants, activeBgVariants, legacySizeAliases };
export type { ButtonProps, ButtonRenderProps, ButtonSize, ButtonSizeCanonical };
