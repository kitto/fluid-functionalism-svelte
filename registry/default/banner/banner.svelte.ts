// Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ 033f95e7
// Svelte: the parts are `banner*.svelte`; this file keeps the types, the tokens, the motion
// config, the focus hand-off and the context through which a BannerDescription tells its
// Banner it is there.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { ValueAnimationTransition } from 'motion';
import { spring } from '#lib/springs.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { ButtonProps } from '#lib/components/ui/button/index.js';

// ---------------------------------------------------------------------------
// Banner is a status message built from parts, the way Card is: Banner owns
// the status color, the icon and the dismiss control; BannerTitle,
// BannerDescription and BannerActions fill the text column.
//
// One status color per banner, and it lands in one place at a time:
//   contrast="low":  a neutral overlay behind the text; only the icon is
//                    colored.
//   contrast="high": a light wash of the status color behind the text.
// There is no solid fill: the status color never sits behind the text at
// full strength. Text stays on the foreground ramp in both, so it reads the
// same on every status.
//
// The parts sit on one grid, so their placement is pure CSS: actions trail
// the title on a title-only banner, and drop under the text when there is a
// description or the banner is narrower than 24rem.
// ---------------------------------------------------------------------------

export type BannerStatus = 'default' | 'info' | 'success' | 'warning' | 'error';
export type BannerContrast = 'low' | 'high';
export type BannerVariant = 'inline' | 'fixed';

// The status color: the icon's fill, and the wash behind a high-contrast
// banner. Default is the foreground, so a neutral banner reads as ink.
// --info, --success and --warning ship with the component: Tailwind 500s in
// light mode, where they carry the light mark cut into a filled glyph, and
// 300s in dark mode, where the mark turns dark. Error reuses --destructive,
// so it matches the app's other error states.
export const TONE: Record<BannerStatus, string> = {
	default: 'var(--foreground)',
	info: 'var(--info)',
	success: 'var(--success)',
	warning: 'var(--warning)',
	error: 'var(--destructive)',
};

// Both fills are translucent, so the banner takes on whatever surface it sits
// on. Grey reads darker than a hue at the same mix, so the neutral wash steps
// down to 8%.
export function fillFor(status: BannerStatus, contrast: BannerContrast) {
	if (contrast === 'low') return 'var(--hover)';
	const amount = status === 'default' ? 8 : 12;
	return `color-mix(in oklab, var(--banner-tone) ${amount}%, transparent)`;
}

export type ColoredStatus = Exclude<BannerStatus, 'default'>;

// ── Motion ───────────────────────────────────────────────
// The space a banner takes (a one-row grid whose track runs between 0fr and
// 1fr) and the banner itself move separately.
//
// Appearing, the row starts opening, and a fast tier later the banner fades
// in while growing from 40% on the slow tier, bounce included. Dismissing,
// the row starts closing at once and the banner rides it: while the row
// closes to 60% of its height, the banner shrinks from 100% to 60% from its
// top edge and fades out, so its visible height always equals the row's and
// the closing row never cuts it. The rest of the close happens with the
// banner already gone. A full-bleed bar can't shrink without pulling its ends
// in from the window edges, so it rides its row instead: it slides down into
// the opening row while fading in, and up out of the closing one while
// fading out, both on the row's curve. Reduced motion keeps the fades and
// snaps the row.
//
// At rest the row is exactly the content height, so rewrapping text never
// waits on a measurement, and fr resolves from layout, so a scaled ancestor
// can't skew it the way it skews a framer "auto" target. In a flex column
// with a gap, the row also takes back one gap, so nothing jumps when the
// banner mounts or unmounts.

/** Every value in the appear and dismiss. */
export interface BannerMotionConfig {
	readonly appear: {
		/** The row opening. */
		readonly row: ValueAnimationTransition<number>;
		/** The banner fading in and growing. */
		readonly banner: ValueAnimationTransition<number>;
		/** The scale the banner grows from. */
		readonly fromScale: number;
	};
	readonly dismiss: {
		/** The row closing. The banner rides it. */
		readonly row: ValueAnimationTransition<number>;
		/** The scale the banner shrinks to, which is also how open the row is
		 *  when the banner is gone. One number, so the banner's visible height
		 *  always equals the row's and the row never cuts it. */
		readonly shrinkTo: number;
	};
}

/** The default appear and dismiss, each value a motion token or derived from
 *  one. Pass a banner's `motion` prop to change them for that banner; spread
 *  these to change one value and keep the rest. */
export const bannerMotion: BannerMotionConfig = {
	appear: {
		// Twice the moderate tier, no bounce.
		row: { type: 'spring', duration: spring.moderate.duration * 2, bounce: 0 },
		// The slow tier, bounce included, starting a fast tier after the row.
		banner: {
			type: 'spring',
			duration: spring.slow.duration,
			bounce: spring.slow.bounce,
			delay: spring.fast.duration,
		},
		fromScale: 0.4,
	},
	dismiss: {
		// easeInOut, twice the moderate exit.
		row: { duration: spring.moderate.exit.duration * 2, ease: 'easeInOut' },
		shrinkTo: 0.6,
	},
};

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Where keyboard focus goes when a banner holding it closes: the first
 *  focusable element after the banner, else the last one before it. */
export function focusNeighbour(banner: HTMLElement) {
	const candidates = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
		(el) => !banner.contains(el) && (el.checkVisibility?.() ?? true),
	);
	const after = candidates.find(
		(el) => banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
	);
	const before = candidates
		.filter((el) => banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)
		.pop();
	(after ?? before)?.focus({ preventScroll: true });
}

// ── Banner context ───────────────────────────────────────
// Svelte: upstream reads its children to see whether a BannerDescription is among them. A
// Svelte component can't, so the description registers itself with its banner instead.

interface BannerContextValue {
	registerDescription: () => () => void;
}

const BannerContext = Symbol('BannerContext');

export function setBannerContext(value: BannerContextValue) {
	setContext(BannerContext, value);
}

export function useBannerContext(): BannerContextValue | undefined {
	return getContext<BannerContextValue | undefined>(BannerContext);
}

// ── Props ────────────────────────────────────────────────

export interface BannerProps extends HTMLAttributes<HTMLDivElement> {
	/** Which status color the banner carries. @default "default" */
	status?: BannerStatus;
	/** "low" — neutral fill, colored icon. "high" — a light wash of the status
	 *  color behind the text. @default "low" */
	contrast?: BannerContrast;
	/** "inline" — a rounded block in the flow of the page. "fixed" — a
	 *  full-bleed bar that sticks to the top of its scroll container and pushes
	 *  the content below it down. @default "inline" */
	variant?: BannerVariant;
	/** Replaces the status icon. Rendered in the status color. */
	icon?: IconComponent;
	/** Shows a dismiss (✕) button. */
	dismissible?: boolean;
	/** Called when the ✕ is pressed. */
	onDismiss?: () => void;
	/** Accessible name for the ✕. @default "Dismiss" */
	dismissLabel?: string;
	/** Controls visibility. Omitted, the banner hides itself when dismissed.
	 *  Either way, closing collapses its height so the content below slides up. */
	open?: boolean;
	/** Pins the banner to one step of the size ladder. Omitted, it follows the
	 *  surrounding SizeProvider. */
	size?: SizeVariant;
	/** Overrides the appear and dismiss values for this banner. Spread
	 *  `bannerMotion` to change one and keep the rest. */
	motion?: BannerMotionConfig;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export type BannerPartProps<T extends HTMLElement = HTMLDivElement> = HTMLAttributes<T> & {
	ref?: T | null;
	children?: Snippet;
};

// ── BannerAction ─────────────────────────────────────────

export type BannerActionVariant = 'primary' | 'secondary' | 'ghost';

// Where each variant sits, whatever order the actions are written in.
// Trailing the title, the strongest action goes last, at the edge: ghost,
// secondary, primary. Under the text it leads, where the eye starts the row:
// primary, secondary, ghost. Tab order follows the markup, so write primary
// first.
export const BANNER_ACTION_ORDER: Record<BannerActionVariant, string> = {
	primary: 'order-3 group-data-described/banner:order-1 @max-sm/banner:order-1',
	secondary: 'order-2',
	ghost: 'order-1 group-data-described/banner:order-3 @max-sm/banner:order-3',
};

export interface BannerActionProps extends Omit<
	ButtonProps,
	'variant' | 'size' | 'render' | 'nativeButton'
> {
	/** @default "secondary" */
	variant?: BannerActionVariant;
	/** Renders a link instead of a button. */
	href?: string;
	/** Opens the href in a new tab. */
	external?: boolean;
}
