// Ported from mickadesign/fluid-functionalism registry/default/badge.tsx @ d26eb157
// Svelte: the component is `badge.svelte`; this file keeps the colors, the variants and the
// props type.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cva, type VariantProps } from 'class-variance-authority';

// ---------------------------------------------------------------------------
// Badge is a short label for status, category or metadata, in 3 variants:
//   solid: a light tint of the color behind foreground text.
//   dot:   a neutral outline and foreground text; only the dot is colored.
//   ghost: the dot and its label alone, no outline and no side padding, in
//          the surrounding text color. For rows and tables, where the label
//          lines up with the column and lifts with the row.
// Each color is a single hex. The solid tint is mixed against the page
// background at render time, so the same hex works in light and dark themes.
// ---------------------------------------------------------------------------

// Tailwind's 500 step for each hue (400 for gray). Text never takes the hue:
// it stays on the foreground color, so it keeps its contrast on every color.
// `accent` is the app's accent (--fluid-accent, #6B97FF without the token),
// for marks like New that should follow the brand color.
export const badgeColors = {
	accent: 'var(--fluid-accent, #6B97FF)',
	gray: '#a3a3a3',
	red: '#ef4444',
	orange: '#f97316',
	amber: '#f59e0b',
	yellow: '#eab308',
	lime: '#84cc16',
	green: '#22c55e',
	emerald: '#10b981',
	teal: '#14b8a6',
	cyan: '#06b6d4',
	blue: '#3b82f6',
	indigo: '#6366f1',
	violet: '#8b5cf6',
	purple: '#a855f7',
	fuchsia: '#d946ef',
	pink: '#ec4899',
	rose: '#f43f5e',
} as const;

export type BadgeColor = keyof typeof badgeColors;

export const badgeVariants = cva(
	// Shrinks to its box (a narrow table cell) and ends its label in an
	// ellipsis rather than being cut at the edge.
	'inline-flex min-w-0 max-w-full items-center whitespace-nowrap',
	{
		variants: {
			variant: {
				solid: '',
				dot: 'border border-border text-foreground',
				ghost: '',
			},
			// The two-step size ladder shared by every control: 24px tall by
			// default, 20px compact. The height is fixed rather than padded so the
			// trimmed label below can't shrink the badge.
			size: {
				default:
					'h-6 px-2.5 text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] gap-1.5',
				compact:
					'h-5 px-2 text-[length:var(--fs-caption-compact,11px)] leading-[var(--lh-caption-compact,14px)] gap-1',
			},
		},
		// Ghost has nothing to pad away from, so its dot sits on the edge.
		compoundVariants: [{ variant: 'ghost', className: 'px-0' }],
		defaultVariants: {
			variant: 'solid',
			size: 'default',
		},
	},
);

export type BadgeSizeCanonical = 'default' | 'compact';

/** Public size values: the canonical two-size scale plus the pre-sizes-system
 *  aliases, kept so existing call sites keep compiling. Aliases resolve onto
 *  the canonical ladder (sm → compact; md/lg → default). */
export type BadgeSize = BadgeSizeCanonical | 'sm' | 'md' | 'lg';

export const legacySizeAliases: Partial<Record<BadgeSize, BadgeSizeCanonical>> = {
	sm: 'compact',
	md: 'default',
	lg: 'default',
};

export interface BadgeProps
	extends
		Omit<HTMLAttributes<HTMLSpanElement>, 'color' | 'children'>,
		Omit<VariantProps<typeof badgeVariants>, 'size'> {
	color?: BadgeColor;
	/** Omitted, the badge follows the surrounding SizeProvider. Legacy
	 *  sm/md/lg values still resolve. */
	size?: BadgeSize;
	/** Svelte: a snippet, for upstream's ReactNode children. */
	children?: Snippet;
	ref?: HTMLSpanElement | null;
}
