<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ d26eb157 (SettingsContent) -->
<script lang="ts">
	/**
	 * The inner settings content: reused in the right column and mobile drawer.
	 * `credit={false}` where the host shows the credit elsewhere. `inset` (on
	 * by default) starts the labels 8px in, under the right panel's group
	 * label; the mobile sheet turns it off, so they start under its heading.
	 *
	 * Svelte: Primitive offers Base UI alone, as Radix isn't ported.
	 */
	import type { IconComponent } from '#lib/icon-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape, useShapeContext, type ShapeVariant } from '#lib/shape-context/index.js';
	import { useSizeContext, type SizeVariant } from '#lib/size-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import { ACCENT_ORDER, accentLabel } from '#lib/accent.js';
	import { accentHexOf, accentSwatches, useAccent } from '#lib/docs/accent.svelte.js';
	import { headingFontLabel, useHeadingFont } from '#lib/docs/heading-font.svelte.js';
	import HeadingWeightSelect from '#lib/docs/heading-weight-select.svelte';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { spring } from '#lib/springs.js';
	import {
		iconLibraryLabels,
		iconLibraryOrder,
		useIconLibrary,
		type IconLibrary,
	} from '#lib/docs/icon-playground.svelte.js';
	import { HOVER_MODES, type HeadingFont, type HoverMode } from '#lib/docs/site-settings.js';
	import { HOVER_MODE_LABELS, useHoverModeSetting } from '#lib/docs/hover-mode.svelte.js';
	import { useBase, type Base } from '#lib/base-context.svelte.js';
	import { useThemeContext, type Theme } from './theme-context.svelte.js';
	import { setSettingHover, setSettingInset } from './settings-context.js';
	import SettingRow from './setting-row.svelte';
	import { ColorPickerPopover } from '#lib/components/ui/color-picker/index.js';
	import AccentContrastNote from './accent-contrast-note.svelte';
	import Credit from './credit.svelte';
	import StarterPromptButton from './starter-prompt-button.svelte';
	import { cn } from '#lib/utils.js';

	let { credit = true, inset = true }: { credit?: boolean; inset?: boolean } = $props();

	/** The Heading font select's last row: an action, not a value. */
	const BROWSE = '__browse';

	const themeCtx = useThemeContext();
	const shapeCtx = useShapeContext();
	const sizeCtx = useSizeContext();
	const iconCtx = useIconLibrary();
	const baseCtx = useBase();
	const headingFont = useHeadingFont();
	const accent = useAccent();
	const hoverMode = useHoverModeSetting();
	const shapeClasses = useShape();
	const reduceMotion = $derived.by(useReducedMotion());
	// Svelte: AnimatePresence's initial={false} for the Heading weight row.
	const group = presenceGroup();
	let listRef = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(() => listRef);
	setSettingHover(hover.registerItem);
	setSettingInset(() => inset);

	// While a row's menu is open the list's highlight goes out and stays out:
	// the menu has the pointer's attention. Moves in the menu are already
	// ignored, but the pointer still crosses the trigger on its way there.
	// Closing it, the next move lights a row again, fading in where it lands.
	let menuOpen = $state(false);
	$effect(() => {
		const list = listRef;
		if (!list) return;
		const sync = () => {
			menuOpen = !!list.querySelector('[aria-expanded="true"]');
		};
		const observer = new MutationObserver(sync);
		observer.observe(list, {
			subtree: true,
			attributes: true,
			attributeFilter: ['aria-expanded'],
		});
		sync();
		return () => observer.disconnect();
	});
	$effect(() => {
		if (!menuOpen) return;
		hover.handlers.onmouseleave();
		hover.handlers.onmouseenter();
	});

	const icons = useIcons();

	const themeOptions: { label: string; value: Theme; icon: IconComponent }[] = $derived([
		{ label: 'System', value: 'system', icon: icons.monitor },
		{ label: 'Light', value: 'light', icon: icons.sun },
		{ label: 'Dark', value: 'dark', icon: icons.moon },
	]);

	const shapeOptions: { label: string; value: ShapeVariant; icon: IconComponent }[] = $derived([
		{ label: 'Sharp', value: 'sharp', icon: icons.square },
		{ label: 'Rounded', value: 'rounded', icon: icons['rectangle-horizontal'] },
		{ label: 'Pill', value: 'pill', icon: icons.circle },
	]);

	const sizeOptions: { label: string; value: SizeVariant }[] = [
		{ label: 'Default', value: 'default' },
		{ label: 'Compact', value: 'compact' },
	];

	const iconOptions = $derived(
		iconLibraryOrder.map((lib) => ({
			label: iconLibraryLabels[lib],
			value: lib,
			icon: icons.palette,
		})),
	);

	const baseOptions: { label: string; value: Base; icon: IconComponent }[] = $derived([
		{ label: 'Base UI', value: 'base', icon: icons['square-library'] },
	]);
	const customFontMotion = (): MotionProps => ({
		initial: group.initial({ gridTemplateRows: '0fr', opacity: 0 }),
		animate: { gridTemplateRows: '1fr', opacity: 1 },
		// Reduced motion: the row snaps open or shut, and only fades.
		transition: reduceMotion
			? { duration: 0, opacity: { duration: spring.moderate.duration } }
			: spring.moderate,
	});
</script>

<div class="flex flex-col gap-2">
	<!-- The settings, stacked with no gap under one fluid hover. -->
	<div
		bind:this={listRef}
		class="relative flex flex-col"
		{@attach group.attach}
		onmouseenter={hover.handlers.onmouseenter}
		onmouseleave={hover.handlers.onmouseleave}
		onclick={hover.handlers.onclick}
		onmousemove={menuOpen ? undefined : hover.handlers.onmousemove}
		role="presentation"
	>
		<FluidHoverHighlight {hover} class={shapeClasses.input} />
		<SettingRow
			label="Theme"
			hoverIndex={0}
			shortcut="T"
			index={themeOptions.findIndex((o) => o.value === themeCtx.theme)}
		>
			<Select value={themeCtx.theme} onValueChange={(v) => themeCtx.setTheme(v as Theme)}>
				<SelectTrigger
					variant="borderless"
					class="min-w-0 w-auto px-2 text-site-body"
					icon={themeOptions.find((o) => o.value === themeCtx.theme)?.icon}
				/>
				<SelectContent>
					{#each themeOptions as o, i (o.value)}
						<SelectItem value={o.value} index={i} icon={o.icon}>{o.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</SettingRow>
		<SettingRow
			label="Accent"
			hoverIndex={1}
			shortcut="A"
			index={accent.custom ? ACCENT_ORDER.length : ACCENT_ORDER.indexOf(accent.preset)}
		>
			<!-- The presets are the picker's swatches; any other color is a
			     custom accent. The trigger reads like the selects: the name
			     (or hex) in the foreground, then the color. -->
			<ColorPickerPopover
				value={accent.hex}
				onValueChange={(_, parsed) => accent.setColor(accentHexOf(parsed))}
				swatches={accentSwatches(accent.dark)}
				triggerLabel={accentLabel(accent.preset, accent.custom)}
				triggerShowValue={false}
				triggerClassName="border-transparent px-2 text-site-body [&_span]:px-0 [&_span]:text-foreground"
			/>
		</SettingRow>
		<AccentContrastNote hex={accent.hex} dark={accent.dark} />
		<SettingRow
			label="Heading font"
			hoverIndex={2}
			shortcut="F"
			index={headingFont.fonts.indexOf(headingFont.font)}
		>
			<!-- The last row is an action, not a value: it opens the
			     Google Fonts picker and leaves the selection alone. -->
			<!-- Svelte: a function binding, so the select keeps showing the font while the
			     picker is open (an unbound value would take "Browse" locally; see select-base). -->
			<Select
				bind:value={
					(): string => headingFont.font,
					(v: string) =>
						v === BROWSE ? headingFont.browse() : headingFont.setFont(v as HeadingFont)
				}
			>
				<SelectTrigger variant="borderless" class="min-w-0 w-auto px-2 text-site-body" />
				<SelectContent>
					{#each headingFont.fonts as f, i (f)}
						<SelectItem value={f} index={i}>{headingFontLabel(f, headingFont.custom)}</SelectItem>
					{/each}
					<SelectItem value={BROWSE} index={headingFont.fonts.length}>
						Browse Google Fonts…
					</SelectItem>
				</SelectContent>
			</Select>
		</SettingRow>
		<!-- Only while a custom Google Fonts family is the heading font. It
		     opens and closes in place (grid rows 0fr to 1fr), so the rows
		     below slide instead of jumping. Clipped only while it moves: at rest
		     the select's focus ring needs the room. -->
		{#if headingFont.font === 'custom' && headingFont.custom}
			<div
				class="grid"
				style:overflow="hidden"
				style={motionStyle(customFontMotion)}
				{@attach motion(customFontMotion)}
				{@attach (node) => {
					// framer's transitionEnd: overflow goes visible once the row is open.
					const id = setTimeout(
						() => (node.style.overflow = 'visible'),
						reduceMotion ? 0 : spring.moderate.duration * 1000,
					);
					return () => clearTimeout(id);
				}}
				out:presence={{
					exit: {
						gridTemplateRows: '0fr',
						opacity: 0,
						overflow: 'hidden',
						transition: reduceMotion
							? { duration: 0, opacity: spring.moderate.exit }
							: spring.moderate.exit,
					},
				}}
			>
				<div class="min-h-0">
					<SettingRow label="Heading weight" hoverIndex={3}>
						<HeadingWeightSelect triggerClassName="min-w-0 w-auto px-2 text-site-body" />
					</SettingRow>
				</div>
			</div>
		{/if}
		<SettingRow
			label="Radius"
			hoverIndex={4}
			shortcut="R"
			index={shapeOptions.findIndex((o) => o.value === shapeCtx.shape)}
		>
			<Select value={shapeCtx.shape} onValueChange={(v) => shapeCtx.setShape(v as ShapeVariant)}>
				<SelectTrigger
					variant="borderless"
					class="min-w-0 w-auto px-2 text-site-body"
					icon={shapeOptions.find((o) => o.value === shapeCtx.shape)?.icon}
				/>
				<SelectContent>
					{#each shapeOptions as o, i (o.value)}
						<SelectItem value={o.value} index={i} icon={o.icon}>{o.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</SettingRow>
		<SettingRow
			label="Size"
			hoverIndex={5}
			shortcut="S"
			index={sizeOptions.findIndex((o) => o.value === sizeCtx.size)}
		>
			<Select value={sizeCtx.size} onValueChange={(v) => sizeCtx.setSize(v as SizeVariant)}>
				<SelectTrigger variant="borderless" class="min-w-0 w-auto px-2 text-site-body" />
				<SelectContent>
					{#each sizeOptions as o, i (o.value)}
						<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</SettingRow>
		<SettingRow
			label="Icons"
			hoverIndex={6}
			shortcut="I"
			index={iconOptions.findIndex((o) => o.value === iconCtx.iconLibrary)}
		>
			<Select
				value={iconCtx.iconLibrary}
				onValueChange={(v) => iconCtx.setIconLibrary(v as IconLibrary)}
			>
				<SelectTrigger variant="borderless" class="min-w-0 w-auto px-2 text-site-body" />
				<SelectContent>
					{#each iconOptions as o, i (o.value)}
						<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</SettingRow>
		<SettingRow
			label="Hover"
			hoverIndex={7}
			shortcut="H"
			index={HOVER_MODES.indexOf(hoverMode.mode)}
		>
			<Select value={hoverMode.mode} onValueChange={(v) => hoverMode.setMode(v as HoverMode)}>
				<SelectTrigger variant="borderless" class="min-w-0 w-auto px-2 text-site-body" />
				<SelectContent>
					{#each HOVER_MODES as m, i (m)}
						<SelectItem value={m} index={i}>
							{HOVER_MODE_LABELS[m]}
						</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</SettingRow>
		<SettingRow
			label="Primitive"
			hoverIndex={8}
			index={baseOptions.findIndex((o) => o.value === baseCtx.base)}
		>
			<Select value={baseCtx.base} onValueChange={(v) => baseCtx.setBase(v as Base)}>
				<SelectTrigger variant="borderless" class="min-w-0 w-auto px-2 text-site-body" />
				<SelectContent>
					{#each baseOptions as o, i (o.value)}
						<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</SettingRow>
	</div>

	<!-- The home page's install prompt, carrying everything set above.
	     mt-2 + the column's gap-2: 16px under the rows, and the same 16px
	     (mb-2 + gap-2) on to the credit when it follows. -->
	<StarterPromptButton size="sm" class={cn('mt-2 w-full', credit && 'mb-2')} />

	{#if credit}
		<Credit {inset} />
	{/if}
</div>
