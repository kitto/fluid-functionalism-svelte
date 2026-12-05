// Ported from mickadesign/fluid-functionalism lib/docs/prompt-entries.ts @ 6c7bfa59
// Svelte: usage snippets and props in Svelte 5 for the pages this site has, with the API
// differences in .upstream/DIVERGENCES.md (class, lowercase events, snippets for ReactNode,
// render snippets for asChild, bind: for controlled values). The craft notes stay upstream:
// they ship in upstream's skill, which this site doesn't serve.

/** Per-page usage snippet and props list for the "Copy prompt" button.
 *  Keyed by doc page slug. `install-prompt.ts` derives the rest (install
 *  command, description, docs URL). Keep imports pointing at the installed
 *  paths (`$lib/components/ui/*`, `$lib/*`, `$lib/hooks/*`).
 *  tests/install-prompt.node.test.ts checks them against registry.json. */
export interface PromptEntry {
	/** Minimal composition, ~12 lines, imports from the installed path. */
	usage: string;
	/** One line per prop: `name: type (default X). What it does.` */
	props: string[];
	/** Extra sentence when usage needs a note. */
	flavorNote?: string;
}

export const PROMPT_ENTRIES: Record<string, PromptEntry> = {
	'fluid-hover': {
		usage: `<!-- List.svelte -->
<script lang="ts">
  import { useFluidHover } from '$lib/hooks/use-fluid-hover.svelte';
  import { FluidHoverHighlight } from '$lib/components/ui/fluid-hover-highlight';
  import Row from './Row.svelte';

  let { rows }: { rows: string[] } = $props();
  let container = $state<HTMLDivElement | null>(null);
  const hover = useFluidHover(() => container); // options getter: () => ({ axis: 'y' | 'x' | 'xy' })
</script>

<div bind:this={container} class="relative flex flex-col gap-0.5 p-2" {...hover.handlers}>
  <FluidHoverHighlight {hover} class="rounded-lg" />
  {#each rows as label, i (label)}
    <Row index={i} registerItem={hover.registerItem}>{label}</Row>
  {/each}
</div>
<!-- Inside Row: let el = $state<HTMLButtonElement | null>(null);
     useRegisterFluidHoverItem(() => registerItem, () => index, () => el);
     then render <button bind:this={el} class="relative z-10 ..."> -->`,
		props: [
			'axis: "y" | "x" | "xy" (default "y"). Hook option. Which way the list runs: y for lists, x for strips, xy for grids.',
			'isItemDisabled: (el: HTMLElement) => boolean. Hook option. Skips an item: never lit, never clicked.',
			'gapClick: boolean | { maxDistance?: number } (default true). Hook option. A click between items goes to the lit one.',
			'handlers: { onmouseenter, onmousemove, onmouseleave, onclick }. Returned. Spread onto the container.',
			'registerItem: (index, element | null) => void. Returned. Give it to each row via useRegisterFluidHoverItem (getters); indices start at 0.',
			'activeIndex: number | null. Returned. The lit item, also set as data-fluid-hover-active on the item.',
			'setActiveIndex: (index | null) => void. Returned. Light an item yourself, for keyboard focus.',
			'remeasure: () => void. Returned. Measure again and hide the highlight until done; call it when a popup opens.',
			"FluidHoverHighlight hover: the hook's return value; the highlight reads what it needs from it.",
			'FluidHoverHighlight transition: AnimationOptions | false (default spring.fast). The travel; false snaps in place after a reflow.',
		],
	},
	motion: {
		usage: `<script lang="ts">
  import { motion, presence } from '$lib/motion';
  import { spring } from '$lib/springs';
</script>

<!-- fast: 0.08s, bounce 0. Hover, fades, tooltips, focus rings.
     moderate: 0.16s, bounce 0. Dropdowns, tabs, short travel, panels that must land exactly.
     slow: 0.24s, bounce 0.12. Dialogs, drawers, large surfaces.
     spring.<tier> is the enter; spring.<tier>.exit is the matching exit tween. -->
{#if open}
  <div
    {@attach motion(() => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: spring.fast }))}
    out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
  ></div>
{/if}`,
		props: [
			'spring.fast: { type: "spring", duration: 0.08, bounce: 0, exit: { duration: 0.06 } }. Hover, fades, tooltips, focus rings.',
			'spring.moderate: { type: "spring", duration: 0.16, bounce: 0, exit: { duration: 0.12 } }. Critically damped: dropdowns, tabs, drawers, short travel.',
			'spring.slow: { type: "spring", duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } }. Dialogs, drawers, large surfaces.',
			'spring.<tier>.exit: tween config. Pass as the transition of an exit; never reuse the enter spring for a dismissal.',
			'exitFallbackMs(tier): number. Exit duration in ms plus a 100ms buffer, for deferred-unmount timers that guard an exit tween.',
			'motion(() => props): attachment. The motion/react motion.div props (initial, animate, transition) as a getter, on any element.',
			'presence: transition. out:presence={{ exit }} plays the exit before Svelte removes the element, as AnimatePresence does.',
		],
	},
	reveal: {
		usage: `<!-- A page read once: the 1st child is the hero, later children rise on scroll. -->
<Header />
<main class="reveal-landing">
  <Hero />
  <ProductShot />
  <Features />
</main>
<Footer />

<!-- The app itself: every child steps in on load, nothing on scroll.
     Slow data shows a Skeleton block, then swaps in and plays its step. -->
<Sidebar />
<main class="reveal-product">
  <Header />
  <div class="reveal-swap">
    <ThreadsSkeleton class="reveal-items" />
    {#if threads}<Threads class="reveal-items" rows={threads} />{/if}
  </div>
</main>`,
		props: [
			'.reveal-landing: class. A page read once: the hero plays on load, every later section rises on scroll, and each leaves the same way at the top. 12px rise, 0.94 scale, 0.1s steps, from 12px to 120px of scroll.',
			'.reveal-landing-subtle: class. 8px rise, 0.98 scale, 0.06s steps, from 8px to 60px of scroll.',
			'.reveal-scroll: class. Inside a landing preset, makes a deeper element (a grid card) a scroll section of its own; nested in another, it follows half a range later.',
			'.reveal-product: class. The app: every block fades in on load, 0.06s apart. Nothing moves on scroll.',
			'.reveal-product-subtle: class. 0.04s steps.',
			'.reveal-swap: class. Stacks a skeleton and its real block; add the block when the data lands and one crossfades into the other.',
			'.reveal-items: class. Children arrive one by one, 8 steps at most, inside a preset or beside it.',
		],
	},
	scrollbars: {
		usage: `<script lang="ts">
  import { ScrollArea } from '$lib/components/ui/scroll-area';
</script>

<!-- class constrains the outer box; viewportClassName goes on the inner
     scrolling viewport, where the scroll-fade / scroll-fade-x utility lives. -->
<ScrollArea orientation="horizontal" viewportClassName="scroll-fade-x" class="w-full">
  <div class="flex w-max gap-2 p-3">
    {#each months as month (month)}
      <div class="flex h-20 w-28 shrink-0 items-center justify-center border border-border">
        {month}
      </div>
    {/each}
  </div>
</ScrollArea>`,
		props: [
			'orientation: "vertical" | "horizontal" | "both" (default "vertical"). Which axes get scrollbars.',
			'viewportClassName: string. Classes for the inner scrolling viewport, where the scroll-fade utility goes.',
			'class: string. Classes for the outer container; set the height or width constraint here.',
		],
	},
	sizes: {
		usage: `<!-- Toolbar.svelte -->
<script lang="ts">
  import { SizeProvider, useSize } from '$lib/size-context';

  // One SizeProvider pins every control in its subtree to a step:
  // default is 36px controls, compact is 28px. Components also take a
  // per-instance size prop that wins over the provider.
  const sizeClasses = useSize(); // Tailwind classes plus icon px for the current step
</script>

<SizeProvider size="compact">
  <div class="flex items-center {sizeClasses.gap}">...</div>
</SizeProvider>`,
		props: [
			'SizeProvider size: "default" | "compact". Controlled variant; pins every control in the subtree to one step.',
			'SizeProvider defaultSize: "default" | "compact" (default "default"). Uncontrolled initial variant, switchable via useSizeContext().setSize.',
			"useSize(override?): SizeClasses. A live object { variant, control, controlHeight, segmentItem, segmentPad, text, field, type, px, itemPx, gap, icon } (field = text plus 16px on touch screens, for editable fields; type = one size + leading class per role) for the current step. Read its fields where you use them; don't destructure.",
			'useSizeVariant(override?): () => "default" | "compact". A getter for the resolved step, honoring a per-component override over the provider.',
			'useSizeContext(): { size, setSize }. Read or switch the step from inside a SizeProvider.',
			'useTypeScale(override?): Record<TypeScaleRole, number>. Font size in px per role (display, title, subtitle, body, caption, micro) for the current step. Line heights are in typeStyles and the --lh-* tokens.',
			'size (on components): "default" | "compact" (default from provider). Per-component override on Button, Badge, Select, Tabs, Dropdown, Accordion, Card and most others.',
		],
	},
	typography: {
		usage: `<script lang="ts">
  import { typeClass } from '$lib/type-scale'; // plain TypeScript, fine on the server
  import { useSize } from '$lib/size-context';

  // Or follow the surrounding SizeProvider:
  const sizeClasses = useSize(); // sizeClasses.type.caption, sizeClasses.type.body, ...
</script>

<!-- Six roles (display, title, subtitle, body, caption, micro), each a size and
     a leading, at the default and compact steps of the size ladder. -->
<p class={typeClass('caption')}>Last updated 4 minutes ago</p>
<p class={typeClass('caption', 'compact')}>In a dense toolbar</p>

<!-- Theme utilities from the tokens: text-caption, text-body, ...
     Stock tailwind-merge reads a bare text-caption as a color, so prefer
     typeClass() inside cn(). -->

<!-- Prose (rendered markdown, chat replies, editors), same install: -->
<article class="typeset">{@html markdown}</article>
<!-- One notch down in a compact region: -->
<article class={cn('typeset', compact && 'typeset-compact')}>{@html markdown}</article>`,
		props: [
			'typeClass(role, variant = "default"): string. Size + leading classes with px fallbacks for one role at one step.',
			'useSize().type: Record<TypeScaleRole, string>. The same classes for the resolved step.',
			'useTypeScale(override?): Record<TypeScaleRole, number>. Font size in px per role for the resolved step.',
			'.typeset: sets plain elements in the type styles, as on the site. .typeset-compact (next to it) steps it down; .not-typeset opts a subtree out; .typeset-scroll wraps wide tables.',
		],
	},
	surfaces: {
		usage: `<script lang="ts">
  import { Elevated } from '$lib/elevated';
  import { SurfaceProvider, useSurface } from '$lib/surface-context';
  import { surfaceClasses } from '$lib/surface-classes';
  import { nestedRadius, useShape } from '$lib/shape-context';

  // Manual: const surface = useSurface(); const level = $derived(Math.min(surface() + 2, 8));
  // then class={surfaceClasses(level)}
  // Nested corner: const shape = useShape();
  // const inner = nestedRadius(shape.containerRadius, padding, borderWidth);
</script>

<!-- Elevated reads the substrate from context, computes min(substrate + offset, 8),
     applies the surface background and shadow classes, then re-provides the new
     level so nested surfaces keep climbing the ladder. -->
<Elevated offset={2} class="rounded-xl p-2">        <!-- popover / dropdown: 2 above -->
  <Elevated offset={4} shadowLevel={5}>...</Elevated> <!-- dialog: 4 above, fixed shadow -->
</Elevated>`,
		props: [
			'offset: number. Steps above the current substrate; the surface level becomes min(substrate + offset, 8). Use 2 for dropdown, popover, select menu and 4 for dialog, modal.',
			'shadowLevel: number (default the computed level). Override the shadow level so a dropdown keeps a constant shadow weight however deep it nests.',
			'class: string. Merged after the surface classes; radius and padding go here.',
			'...div props: HTMLAttributes<HTMLDivElement>. Everything else is forwarded to the div; bind:ref gives the element.',
			'SurfaceProvider value: number. Set the substrate for a subtree by hand (1 page, 3 popover, 5 dialog).',
			'useSurface(): () => number. A getter for the current substrate level from context, 1 when no provider is present.',
			'surfaceClasses(bgLevel, shadowLevel = bgLevel): string. Background plus shadow Tailwind classes for a level, for components that do not use Elevated.',
			'nestedRadius(outerRadius, inset, borderWidth = 0): number. Returns max(0, outerRadius - inset - borderWidth) for concentric nested corners.',
		],
	},
	accordion: {
		usage: `<script lang="ts">
  import {
    AccordionGroup, AccordionItem, AccordionTrigger, AccordionContent,
  } from '$lib/components/ui/accordion';
</script>

<!-- Standalone: one Accordion, one item. Grouped: AccordionGroup with an
     index on every AccordionItem so the fluid hover highlight can track rows. -->
<AccordionGroup type="single" collapsible defaultValue="item-1">
  <AccordionItem value="item-1" index={0}>
    <AccordionTrigger>Getting started</AccordionTrigger>
    <AccordionContent>Install the component and import it into your project.</AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-2" index={1}>
    <AccordionTrigger>Styling</AccordionTrigger>
    <AccordionContent>Pill or rounded, and every transition is a spring.</AccordionContent>
  </AccordionItem>
</AccordionGroup>`,
		props: [
			'type: "single" | "multiple" (default "single"). Whether one or multiple items can be expanded.',
			'collapsible: boolean (default true). Allow collapsing all items when type is single.',
			'defaultValue: string | string[]. Initially expanded item value(s).',
			'value: string | string[]. Bindable (bind:value) expanded value(s).',
			'onValueChange: (value) => void. Callback when expanded state changes.',
			'highlight: "trigger" | "item" (default "item"). What an open item tints: item fills the row and its panel, trigger scopes the fill to the row and shows it on hover.',
			'AccordionItem value: string. Unique identifier for this item.',
			'AccordionItem index: number. Position for fluid hover. Required inside AccordionGroup, omit for standalone.',
			'AccordionItem disabled: boolean (default false). Whether this item is disabled.',
			'AccordionTrigger / AccordionContent children: Snippet. Trigger label and collapsible content.',
		],
	},
	'ask-user-questions': {
		usage: `<script lang="ts">
  import { AskUserQuestions, type AskUserQuestion } from '$lib/components/ui/ask-user-questions';

  const questions: AskUserQuestion[] = [
    {
      id: 'role',
      title: "What's your role?",
      options: [
        { id: 'design', title: 'Designer', description: 'Visual / interaction' },
        { id: 'eng', title: 'Engineer', description: 'Frontend / backend' },
        { id: 'pm', title: 'PM', description: 'Product / program' },
      ],
    },
    { id: 'tools', title: 'Which tool do you use most?', multiSelect: true, options: [/* 2 to 5 options */] },
  ];
</script>

<AskUserQuestions {questions} onComplete={(answers) => console.log(answers)} />`,
		props: [
			'questions: AskUserQuestion[]. Ordered list of questions to ask; 2 to 5 options per question is recommended.',
			'currentIndex: number. Bindable (bind:currentIndex) index of the active question.',
			'defaultCurrentIndex: number (default 0). Initial question index (uncontrolled).',
			'answers: Record<string, AskUserAnswer>. Bindable (bind:answers) answers map keyed by question id.',
			'onComplete: (answers: Record<string, AskUserAnswer>) => void. Called after the last question is answered or submitted.',
			'onSkip: (questionId: string, index: number) => void. Called when the user clicks Skip on a question.',
			'skipLabel: string (default "Skip"). Label for the skip control in the header.',
			'AskUserQuestion: { id, title, options?, multiSelect?, allowOther?, skippable?, layout?: "inline" | "stacked", chipPosition?: "left" | "right", freeText?, freeTextValidate? }. multiSelect adds a Next button; allowOther adds an inline textarea; freeText makes a textarea the only answer.',
			'AskUserOption: { id, title, description? }. Bold title plus muted description per row.',
			'AskUserAnswer: { questionId, selectedIds: string[], otherText?, skipped? }. What each question resolves to.',
		],
	},
	badge: {
		usage: `<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
</script>

<Badge color="violet">Fiction</Badge>
<Badge color="amber">Science</Badge>
<Badge variant="ghost" color="green">Philosophy</Badge>
<Badge size="compact" color="blue">History</Badge>`,
		props: [
			'variant: "solid" | "dot" | "ghost" (default "solid"). Solid uses a tinted background; dot shows a colored indicator in an outline; ghost is the indicator and label alone, for tables.',
			'size: "default" | "compact" (default from SizeProvider). Step on the size ladder; legacy sm/md/lg values resolve as aliases.',
			'color: BadgeColor (default "gray"). accent (the app\'s --fluid-accent), or a Tailwind palette name: gray, red, orange, amber, yellow, lime, green, emerald, teal, cyan, blue, indigo, violet, purple, fuchsia, pink, rose.',
		],
	},
	breadcrumb: {
		usage: `<script lang="ts">
  import {
    Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
    BreadcrumbPage,
  } from '$lib/components/ui/breadcrumb';
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/docs">Docs</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`,
		props: [
			'Breadcrumb size: "default" | "compact". Pins the trail to 28px or 24px crumbs.',
			'BreadcrumbLink render: a tag name, or a snippet that spreads the props it receives onto a framework link and renders their children.',
			"BreadcrumbButton: a <button> crumb. Spread a DropdownTrigger render snippet's props onto it to open a menu from a step; its chevron points down while open.",
			'Breadcrumb separator: string | Snippet | null (default chevron-right). The trailing glyph of every crumb but the last.',
			'BreadcrumbEllipsis: the collapsed middle; wrap it in a BreadcrumbButton with an aria-label.',
			'useBreadcrumbCollapse(() => ({ count })): returns { listRef, hidden }; attach listRef to BreadcrumbList ({@attach listRef}) and hide the middle steps while hidden > 0.',
		],
	},
	'color-picker': {
		usage: `<script lang="ts">
  import { ColorPicker, ColorPickerPopover } from '$lib/components/ui/color-picker';

  let color = $state('#6B97FF');
</script>

<!-- Inline panel, controlled -->
<ColorPicker bind:value={color} />

<!-- Popover with a trigger tile and label -->
<ColorPickerPopover triggerLabel="Fill" defaultValue="#6B97FF" />`,
		props: [
			'value: string. Controlled color value in any supported format; bindable (bind:value).',
			'defaultValue: string (default "#6B97FF"). Initial color when uncontrolled.',
			'onValueChange: (value, parsed) => void. Fired on every change with the formatted string and a parsed color object.',
			'format: "hex" | "rgb" | "hsl" | "oklch". Controlled format selection.',
			'defaultFormat: "hex" | "rgb" | "hsl" | "oklch" (default "hex"). Initial format when uncontrolled.',
			'swatches: (string | { color, label? })[]. Optional preset swatches; a label names the color in a tooltip and to screen readers. The strip is hidden when omitted.',
			'hideEyedropper: boolean (default false). Force-hide the eyedropper button.',
			'ColorPickerPopover triggerLabel: string. Optional label rendered next to the color tile.',
			'ColorPickerPopover triggerShowValue: boolean (default true). Show the hex value next to the tile.',
			'ColorPickerPopover triggerShowRemove: boolean (default false). Render an X button on the trigger; pairs with onTriggerRemove.',
		],
	},
	banner: {
		usage: `<script lang="ts">
  import {
    Banner, BannerTitle, BannerDescription, BannerActions, BannerAction,
  } from '$lib/components/ui/banner';
</script>

<Banner status="warning" contrast="high" dismissible>
  <BannerTitle>Inter is missing its opsz axis</BannerTitle>
  <BannerDescription>Labels shift when their weight changes. Load Inter's variable font with its opsz axis.</BannerDescription>
  <BannerActions>
    <BannerAction variant="primary">Show the fix</BannerAction>
    <BannerAction>Read the guide</BannerAction>
    <BannerAction variant="ghost">Ignore</BannerAction>
  </BannerActions>
</Banner>`,
		props: [
			'status: "default" | "info" | "success" | "warning" | "error" (default "default"). The status color and the glyph that carries it.',
			'contrast: "low" | "high" (default "low"). low: neutral fill, colored icon. high: a light wash of the status color.',
			'variant: "inline" | "fixed" (default "inline"). fixed: a full-bleed bar that sticks to the top of its scroll container and pushes the content down.',
			'icon: IconComponent. Replaces the status icon, drawn as an outline in the status color.',
			'dismissible: boolean (default false). Shows a ✕ button; onDismiss fires when it is pressed.',
			'open: boolean. Controls visibility; omitted, the ✕ hides the banner on its own. Closing collapses its height.',
			'size: "default" | "compact" (default from SizeProvider). Step on the size ladder.',
			'motion: BannerMotionConfig (default bannerMotion). Overrides the appear and dismiss values for this banner; the exported `bannerMotion` holds the token-derived defaults.',
			'BannerAction: the library Button at its compact size (takes Button props). variant: "primary" | "secondary" | "ghost" (default "secondary"), laid out by variant; href renders a link; external opens it in a new tab.',
			'Confirmation: title, description (string or Snippet), icon, state ("requested" | "approved" | "denied"), onApprove, onDeny, approveLabel, denyLabel, approvedLabel, deniedLabel. A Banner that asks a yes or no question; other Banner props pass through.',
		],
	},
	button: {
		usage: `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Plus, ArrowRight } from '@lucide/svelte';
</script>

<Button variant="primary">Primary</Button>
<Button variant="secondary" leadingIcon={Plus}>Create</Button>
<Button variant="tertiary" trailingIcon={ArrowRight}>Next</Button>
<Button variant="ghost">Ghost</Button>
<Button loading>Saving</Button>
<Button render="a" href="/docs">A link</Button>`,
		props: [
			'variant: "primary" | "secondary" | "tertiary" | "ghost" | "destructive" (default "primary"). Visual style of the button.',
			'size: "default" | "compact" | "icon" | "icon-compact" (default from SizeProvider). Step on the size ladder: 36px default, 28px compact.',
			'loading: boolean (default false). Shows a spinner and disables the button.',
			'active: boolean (default false). Forces the pressed visual, e.g. while a menu the button opened is showing.',
			'leadingIcon: IconComponent. Icon displayed before the label.',
			'trailingIcon: IconComponent. Icon displayed after the label.',
			'shortcut: string | string[]. Key caps after the label ("⌘↵", ["Ctrl", "S"]), display only: bind the keys yourself.',
			'render: string | Snippet. Renders another element as the root, e.g. render="a" with href; the label is always children.',
			'disabled: boolean (default false). Disables the button.',
		],
	},
	calendar: {
		usage: `<script lang="ts">
  import { Calendar, type DateRange } from '$lib/components/ui/calendar';

  let range = $state<DateRange | undefined>();
</script>

<Calendar
  mode="range"
  numberOfMonths={2}
  bind:selected={range}
  booked={[new Date(2026, 10, 12)]}
  disabled={{ before: new Date() }}
/>`,
		props: [
			'mode: "single" | "range" (default "single"). One day, or a start and an end.',
			'selected: Date | DateRange. Bindable (bind:selected); with onSelect the parent owns it.',
			'onSelect: (value) => void. Called on every pick; in range mode the first pick returns a range with no `to`.',
			'booked: Matcher | Matcher[]. Unavailable, struck through, announced as booked.',
			'available: Matcher | Matcher[]. When set, every day it does not match is unavailable.',
			"disabled: Matcher | Matcher[]. Days that can't be picked, e.g. { before: new Date() }.",
			'numberOfMonths: 1 | 2 (default 1). Two months share one fluid hover and hide outside days.',
			'orientation: "auto" | "horizontal" | "vertical" (default "auto"). auto: side by side when the container fits both months.',
			'cellSize: number (default 36, 32 compact). Cell size in px.',
			"dayDetail: (date: Date) => string | number | null. A line under each day's number (a price); null for none. Needs a taller cellSize (56+). A pure function of the date: results are memoized per day until the function changes. dayDetailContent: Snippet<[detail, date]> draws it (a colored price).",
			"required: boolean (default false). Keeps a selection: picking the selected day again doesn't clear it.",
			'fill: boolean (default false). Columns stretch to the container; cellSize caps the row height.',
			'showWeekNumber: boolean (default false). Muted ISO week column.',
			'size: "default" | "compact". Step on the size ladder.',
			'Every other DayPicker prop (weekStartsOn, locale, timeZone, month, onMonthChange, min, max) passes through.',
		],
		flavorNote:
			'Installs calendar plus day-picker, a Svelte port of react-day-picker v10 that holds the date math, grid keys and locale (date-fns).',
	},
	card: {
		usage: `<script lang="ts">
  import {
    Card, CardGroup, CardHeader, CardMedia,
    CardTitle, CardDescription, CardFooter, CardButton,
  } from '$lib/components/ui/card';
  import { Circle } from '@lucide/svelte';
</script>

<CardGroup orientation="inline">
  <Card onclick={() => open(item)}>
    <CardMedia icon={Circle} />
    <CardHeader>
      <CardTitle>Fluid motion</CardTitle>
      <CardDescription>Spring-tuned transitions across three tiers</CardDescription>
    </CardHeader>
    <CardFooter><CardButton>Connect</CardButton></CardFooter>
  </Card>
</CardGroup>`,
		props: [
			'onclick: () => void. Makes the whole card a clickable target (stretched button).',
			'href: string. Makes the whole card a link (stretched anchor).',
			'selected: boolean (default false). Persistent selected fill and title emphasis on top of fluid hover.',
			'disabled: boolean (default false). Dims and disables the card.',
			'dismissible: boolean (default false). Shows a dismiss button, revealed on hover or focus.',
			'onDismiss: () => void. Called when the dismiss button is pressed.',
			'CardGroup orientation: "card" | "inline" (default "card"). Stacked layout or a horizontal row.',
			'CardGroup columns: number (default 1). Grid columns; more than 1 enables 2-D fluid hover.',
			'CardGroup border: "none" | "outlined" (default "none"). Borderless with dividers, or a drawn border.',
			'CardGroup separated: boolean (default false). Individually shaped tiles with a gap instead of one divided block.',
		],
	},
	'carousel-dots': {
		usage: `<script lang="ts">
  import { CarouselDots } from '$lib/components/ui/carousel-dots';

  let slide = $state(0);
  let hovering = $state(false);
</script>

<!-- Static: a solid pill, click a dot to move. -->
<CarouselDots count={4} value={slide} onValueChange={(i) => (slide = i)} />

<!-- Autoplay: the pill fills over 3s, then onValueChange(next). Pause on hover. -->
<CarouselDots
  count={4}
  value={slide}
  onValueChange={(i) => (slide = i)}
  autoplay={{ duration: 3000, paused: hovering }}
/>`,
		props: [
			'count: number. How many dots to show.',
			'value: number. Index of the current dot.',
			"onValueChange: (index: number) => void. Called with a clicked dot's index, and with the next index each time autoplay finishes a slide.",
			'autoplay: boolean | { duration?: number; paused?: boolean; loop?: boolean } (default off). The current pill fills over duration (default 3000ms), then the next slide comes in; loop (default true) wraps to the first. Off under reduced motion.',
			'progress: number | MotionValue<number>. Drive the fill yourself, 0 to 1, when something else owns the clock. Takes precedence over autoplay.',
			'getLabel: (index: number) => string (default "Go to slide N"). Accessible name for each dot.',
		],
	},
	'chat-message': {
		usage: `<script lang="ts">
  import { ChatMessage } from '$lib/components/ui/chat-message';
  import { Copy } from '@lucide/svelte';
</script>

{#snippet actions()}
  <button aria-label="Copy"><Copy size={13} /></button>
{/snippet}

<!-- initial={false}: messages already sent skip the entrance; new ones animate in. -->
<div class="flex flex-col gap-2">
  <ChatMessage from="user" time="Wednesday 6:06 PM" {actions} initial={false}>
    What does "good design" actually mean?
  </ChatMessage>
  <ChatMessage from="assistant" {actions} initial={false}>
    Good design is mostly invisible. You only notice it when it is missing.
  </ChatMessage>
</div>`,
		props: [
			'from: "user" | "assistant". Who sent it: user is a right-aligned accent bubble, assistant is left-aligned plain text.',
			'children: Snippet. Message body. Omit for an attachment-only message.',
			'time: string | Snippet. Pre-formatted timestamp in the hover-revealed meta row. User messages only.',
			'actions: Snippet. Icon-only action buttons next to the timestamp. Row height is always reserved, so nothing shifts.',
			'files: (File | { url, mediaType, filename? })[]. Attachments as square thumbnails above the bubble: Files (images, PDFs) or files at a URL, the AI SDK file part shape.',
			'thumbnailSize: number (default 64). Side length in px of each attachment thumbnail.',
			'initial: false. Skips the entrance, for messages already there when the transcript first renders.',
			'class: string. Merged onto the outer wrapper, e.g. to tweak max-width.',
		],
	},
	checkbox: {
		usage: `<script lang="ts">
  import { Checkbox } from '$lib/components/ui/checkbox';
  import { Field, FieldLabel } from '$lib/components/ui/field';

  let accepted = $state(false);
</script>

<Field orientation="horizontal">
  <Checkbox id="terms" bind:checked={accepted} />
  <FieldLabel for="terms">Accept terms and conditions</FieldLabel>
</Field>`,
		props: [
			'checked: boolean. Bindable (bind:checked); or pass it with onCheckedChange.',
			'defaultChecked: boolean (default false). Initial state when uncontrolled.',
			'indeterminate: boolean (default false). Draws a dash instead of the check, for a partly selected set; clicking reports true.',
			'onCheckedChange: (checked: boolean) => void. Called on every toggle.',
			'size: "default" | "compact". Pins the box to 16px or 14px.',
			'aria-invalid: boolean. Tints the unchecked box red.',
			'disabled: boolean (default false). Dims the box and drops pointer events.',
		],
	},
	'checkbox-group': {
		usage: `<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { CheckboxGroup, CheckboxItem } from '$lib/components/ui/checkbox-group';

  const items = ['Apples', 'Bananas', 'Cherries', 'Dates'];
  const checked = new SvelteSet([0]);
</script>

<CheckboxGroup checkedIndices={checked}>
  {#each items as label, i (label)}
    <CheckboxItem
      index={i}
      {label}
      checked={checked.has(i)}
      onToggle={() => (checked.has(i) ? checked.delete(i) : checked.add(i))}
    />
  {/each}
</CheckboxGroup>`,
		props: [
			'checkedIndices: Set<number>. Checked item indices, read reactively (a SvelteSet, or a new Set on each change); drives the merged background across contiguous picks.',
			'children: Snippet. CheckboxItem children.',
			'CheckboxItem label: string. Text label for the checkbox.',
			'CheckboxItem index: number. Position index within the group.',
			'CheckboxItem checked: boolean. Whether this item is checked.',
			'CheckboxItem onToggle: () => void. Called when this item is toggled.',
		],
	},
	'code-block': {
		usage: `<script lang="ts">
  import { CodeBlock } from '$lib/components/ui/code-block';
</script>

<!-- Plain code, with a language label and a copy button. -->
<CodeBlock language="bash" code="npx shadcn-svelte@latest add …/r/code-block.json" />

<!-- Highlighted markup as children; code stays what gets copied. -->
<CodeBlock language="svelte" code={source} lineNumbers={false}>
  <div>{@html highlightedHtml}</div>
</CodeBlock>

<!-- Command output: wrapped, capped, no header. -->
<CodeBlock code={stdout} wrap maxHeight={240} hideHeader />`,
		props: [
			'code: string. The plain code. Rendered when there are no children, and always what the copy button copies.',
			'language: string. Language label in the header.',
			'title: string | Snippet. Header text in place of the language: a file name, a command.',
			'children: Snippet. Highlighted markup rendered in place of the plain code.',
			'lineNumbers: boolean (default false). Number the lines of plain code.',
			'wrap: boolean (default false). Wrap long lines instead of scrolling sideways.',
			"maxHeight: number. Cap the body's height in px; taller code scrolls.",
			'hideHeader: boolean (default false). Drop the header; the copy button floats top right.',
			'onCopy: () => void. Called after a successful copy.',
		],
	},
	'command-menu': {
		usage: `<script lang="ts">
  import {
    CommandMenu, CommandMenuInput, CommandMenuList, CommandMenuEmpty,
  } from '$lib/components/ui/command-menu';
  import { Plus, Home } from '@lucide/svelte';

  const items = [
    { value: 'new-file', label: 'New file', icon: Plus, group: 'Actions' },
    { value: 'home', label: 'Home', icon: Home, group: 'Go to' },
  ];
</script>

<CommandMenu {items} onSelect={(item) => run(item)}>
  <CommandMenuInput placeholder="Type a command or search…" />
  <CommandMenuList>
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
</CommandMenu>
<!-- Wrap in CommandMenuDialog for the ⌘K modal shell. -->`,
		props: [
			'items: readonly CommandMenuItemData[] (required). The actions. A new array identity is safe: the highlight resets to the first row only when the row values themselves change, so an inline literal costs nothing.',
			"onSelect: (item: CommandMenuItemData) => void. Runs when a row is picked, after the item's own onSelect.",
			'filter: (item, query) => boolean (default defaultCommandMenuFilter). Default: every query word matches label, description, or keywords.',
			'query / defaultQuery / onQueryChange. Controlled (or bind:query) or uncontrolled query (defaultQuery defaults to an empty string).',
			'suggestions: readonly string[]. Values listed first under suggestionsLabel while nothing is typed; a suggested row leaves its own group so it is listed once.',
			"suggestionsLabel: string (default 'Suggestions'). Heading of the suggestions section.",
			'closeOnSelect: boolean (default true). Inside CommandMenuDialog: picking a row closes the dialog.',
			"size: 'default' | 'compact'. Pins field and rows to one step of the size ladder; omitted, both follow the surrounding SizeProvider.",
			'children: Snippet (required). CommandMenuInput, optional CommandMenuTabs/Filters, CommandMenuList, optional CommandMenuFooter.',
		],
	},
	'context-menu': {
		usage: `<script lang="ts">
  import { ContextMenu, ContextMenuTrigger, ContextMenuContent } from '$lib/components/ui/context-menu';
  import { MenuItem } from '$lib/components/ui/menu-item';
</script>

<ContextMenu>
  <ContextMenuTrigger class="h-40 rounded-lg border border-dashed">
    Right-click here
  </ContextMenuTrigger>
  <ContextMenuContent class="w-56">
    <MenuItem index={0} label="Rename" onSelect={rename} />
    <MenuItem index={1} label="Delete" onSelect={remove} />
  </ContextMenuContent>
</ContextMenu>`,
		props: [
			"ContextMenu: onOpenChange (open) => void; disabled keeps the browser's menu; size pins the rows to one ladder step.",
			'ContextMenuTrigger: filter (target: Element) => boolean picks which elements open it; render is a snippet that spreads the props it receives on your element; its oncontextmenu runs first, so record what was clicked there.',
			"ContextMenuContent: DropdownContent's props (checkedIndex, checkedIndices, collisionBoundary, class), side and align fixed; sideOffset defaults to 2.",
		],
	},
	'data-table': {
		usage: `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableColumnHeader,
    DataTableSearch, DataTableViewOptions, DataTablePagination,
    selectColumn, renderComponent, type ColumnDef,
  } from '$lib/components/ui/data-table';

  type Payment = { id: string; email: string; amount: number };
  // payments and isLoading come from your data request.
  let { payments, isLoading }: { payments: Payment[]; isLoading: boolean } = $props();

  const columns: ColumnDef<Payment>[] = [
    selectColumn<Payment>(),
    { accessorKey: 'email', header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Email' }) },
    { accessorKey: 'amount', header: 'Amount' },
  ];

  const table = useDataTable(() => ({ data: payments, columns, pageSize: 5 }));
</script>

<div class="flex flex-col gap-3">
  <div class="flex justify-end gap-1">
    <DataTableViewOptions {table} />
    <DataTableSearch {table} column="email" placeholder="Search emails…" />
  </div>
  <DataTable {table} loading={isLoading} />
  <DataTablePagination {table} />
</div>`,
		props: [
			'useDataTable(() => ({ data, columns, pageSize = 10, ...TableOptions })). TanStack Table (@tanstack/table-core) with the sorted, filtered and paginated row models set; pass every option from one getter so new data reaches the table.',
			'DataTable.table: Table<TData>. What useDataTable returns.',
			'DataTable.size: "default" | "compact" (default from SizeProvider). Pins the rows to one ladder step.',
			'DataTable.empty: { title?, description?, action? } (default title "No results"). The empty body; title and description take a string or a snippet, action a snippet.',
			'DataTable.onRowClick: (row) => void. Clickable rows; clicks on controls in the row are ignored.',
			'DataTable.resizeColumns: boolean (default false). Drag or arrow-key handles on header edges; fixed columns set enableResizing: false and a size.',
			'DataTable.rowHover: boolean (default: by the table). The gliding hover fill on rows; unset, on where a row answers a click and off on a read-only table.',
			'DataTable.cellAlign: "auto" | "center" | "top" (default "auto"). Auto aligns to the top while text wraps.',
			'DataTable.loading: boolean (default false). Skeleton rows the size of real ones; set false with the data in place and each cell crossfades in. loadingRows: number (default the page size).',
			"DataTable.fill: boolean (default false). Fills a flex-column parent's height: rows scroll under a sticky header.",
			'DataTable.reorderColumns: boolean (default false). Drag headers, or Alt + arrow keys, to move data columns.',
			'ColumnDef.header / cell: a string, or a function of the context returning renderComponent(Component, props) or renderSnippet(snippet, value) in place of JSX.',
			'ColumnDef.meta: { label?, className?, lines?: 1 | 2 | "wrap", icon? }. Columns menu name, cell classes, how text fits, and a header icon. Every column is left-aligned.',
			"DataTableColumnHeader: { column, title }. A plain-text header on a data column renders through it too, so every data column has the menu. Click opens the column's menu (Sort ascending / descending / Clear sort, Filter when DataTableFilters is mounted, Move left / right with reorderColumns, Freeze up to here / Unfreeze columns); shift-click adds to the sort.",
			'DataTableSearch: { table, column?, placeholder = "Search…", collapsible = true, width = 224 }. A ghost search button that opens into a ghost field (its width springs open from the button\'s), over one column, or every column when column is omitted. An empty field closes on blur or Esc; collapsible={false} keeps it open. Put it at the toolbar\'s right end, after the Columns button.',
			"useUndoableRows(initial, { getId, limit = 100 }) → { rows, edit, remove, insert, apply, undo, redo, canUndo, canRedo, lastStep }, read live off the object. Pass rows to useDataTable and undo / redo to DataTable's onUndo / onRedo.",
			"DataTableTitle: { children, table?, as = \"h1\", size? }. The table's heading on the toolbar's row, the display role (28px, 24 compact) at semibold; given the table, it steps in 28px past a selection column so it starts where the first data column does; the view tabs and the filter chips step in the same 28px, so all three keep the table's first-column edge with or without boxes. Optional.",
			'DataTableFilters: { table, size? }. An icon-only filter button whose searchable menu adds a filter on a column (by its meta.filter, editor or values: text contains, options, a number range, a range of days).',
			'DataTableFilterChips: { table, size? }. The filters set, one chip each, on their own row between the toolbar and the table, ended by a + Add filter button and then its children; nothing while none is set.',
			'DataTableViewOptions: { table, label = "Columns" }. Icon button menu, with a tooltip, that shows and hides columns.',
			'DataTableRowActions: { children, label = "Row actions" }. The ⋯ menu for a row; children are MenuItems.',
			'DataTablePagination: { table, pageSizes = [10, 20, 50] }. Row count ("10 / 35 rows" across pages) or selection count, a rows-per-page select, page, and previous / next arrow buttons.',
			'selectColumn<TData>(): ColumnDef. Checkbox column; the header box selects every matching row on every page.',
			'rowActionsColumn<TData>(rowMenu, { label? }): ColumnDef. The ⋯ column, sized to line up with the toolbar icons; rowMenu is a snippet of the row that draws its MenuItems.',
		],
	},
	'date-picker': {
		usage: `<script lang="ts">
  import { DatePicker, type TimeRange } from '$lib/components/ui/date-picker';

  let date = $state<Date | undefined>(new Date());
  let time = $state<TimeRange | null>({ start: '11:00', end: '12:45' });
</script>

<DatePicker variant="ghost" bind:value={date} bind:timeRange={time} />`,
		props: [
			'mode: "single" | "range" (default "single"). One date, or a start and an end.',
			'value / defaultValue: Date | DateRange. Bindable (bind:value). A range reaches onValueChange only once both ends are set.',
			'onValueChange: (value) => void. Called on a pick, a complete range, or a clear.',
			'variant: "outline" | "ghost" (default "outline"). A bordered field like Select, or inline text with a hover fill.',
			'placeholder: string (default "Pick a date" / "Pick dates").',
			'presets: { label, range }[]. Range mode: ranges listed beside the calendar.',
			'time / defaultTime / onTimeChange: string | null. One "HH:mm" time on the same day; bind:time. The field shows when time or defaultTime is set (null for empty).',
			'timeRange / defaultTimeRange / onTimeRangeChange: { start, end } | null. A start and an end with the duration shown; bind:timeRange.',
			'step: number (default 15). Minutes between slots.',
			'hourCycle: 12 | 24 (default from the locale).',
			'locale: string. BCP 47 locale for labels and times.',
			'numberOfMonths: 1 | 2 (default 1 single, 2 range). orientation: "auto" | "horizontal" | "vertical".',
			'calendarProps: Partial<CalendarProps>. booked, available, disabled, cellSize, showWeekNumber, weekStartsOn, locale.',
			'clearable: boolean (default true). Outline variant: clear button once a value is set.',
			'open / defaultOpen / onOpenChange: the date popover (bind:open). disabled: boolean. size: "default" | "compact".',
			"name: string. Submits the value with a native form (hidden input, ISO 8601 local: 2026-10-21, 2026-10-21T11:00, or two joined by / for a range or a time range). id: the date trigger's id, for <label for>. aria-label: names the group, read before the date. class: classes on the group.",
		],
		flavorNote:
			'Installs date-picker and date-picker-core on the Base UI Popover, with calendar; import from $lib/components/ui/date-picker.',
	},
	dialog: {
		usage: `<script lang="ts">
  import {
    Dialog, DialogTrigger, DialogContent, DialogHeader,
    DialogFooter, DialogTitle, DialogDescription, DialogClose,
  } from '$lib/components/ui/dialog';
  import { Button } from '$lib/components/ui/button';
</script>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="tertiary" {...props}>Open dialog</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="sm">
    <DialogHeader>
      <DialogTitle>Create teamspace</DialogTitle>
      <DialogDescription>Add a new teamspace to organize your projects.</DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose>
        {#snippet render(props)}<Button variant="ghost" {...props}>Cancel</Button>{/snippet}
      </DialogClose>
      <Button>Create</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`,
		props: [
			'open: boolean. Controlled open state; pair it with onOpenChange.',
			'defaultOpen: boolean (default false). Initial open state.',
			'onOpenChange: (open: boolean) => void. Called when the dialog opens or closes.',
			'modal: boolean (default true). Traps focus and locks page scroll while open.',
			'DialogContent size: "sm" | "lg" | "xl" (default "sm"). Width 400, 540, or 880; xl is a canvas for layouts.',
			'DialogContent container: HTMLElement | null. Portal target; scopes overlay and panel to a positioned container.',
			'DialogTrigger / DialogClose render: string | Snippet. A tag name, or a snippet that spreads the props it receives on your element (a Button).',
		],
	},
	dropdown: {
		usage: `<script lang="ts">
  import { DropdownMenu, DropdownTrigger, DropdownContent } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';
  import { Clock, Star, Users } from '@lucide/svelte';

  const items = [{ icon: Clock, label: 'Recents' }, { icon: Star, label: 'Favorites' }, { icon: Users, label: 'Shared' }];
  let view = $state(0);
</script>

<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}<Button variant="ghost" {...props}>Open menu</Button>{/snippet}
  </DropdownTrigger>
  <DropdownContent checkedIndex={view}>
    {#each items as item, i (item.label)}
      <MenuItem index={i} icon={item.icon} label={item.label} checked={view === i} onSelect={() => (view = i)} />
    {/each}
  </DropdownContent>
</DropdownMenu>`,
		props: [
			'DropdownMenu open: boolean. Controlled open state; defaultOpen and onOpenChange also available.',
			'DropdownTrigger render: string | Snippet. A tag name, or a snippet that spreads the props it receives on your element (a Button).',
			'DropdownContent checkedIndex: number. The checked row; drives the selected background and radio value.',
			'DropdownContent checkedIndices: number[]. Checked rows become checkboxes that keep the menu open; touching picks share one background.',
			'DropdownContent side: "top" | "bottom" | "left" | "right" (default "bottom"). Side of the trigger the popup prefers.',
			'DropdownContent align: "start" | "center" | "end" (default "start"). Alignment against the trigger.',
			'MenuItem icon: IconComponent. Leading icon.',
			'MenuItem label: string. Row text.',
			'MenuItem index: number. Position in the list.',
			'MenuItem checked: boolean (default false). Set it, even to false, for a radio or checkbox row; leave undefined for a plain action.',
			'DropdownSub open: boolean. Open state of one submenu; defaultOpen and onOpenChange also available. Wraps a DropdownSubTrigger and its DropdownSubContent.',
			"DropdownSubTrigger index, label, icon, disabled: a MenuItem row among its parent's rows, with a trailing chevron. Hover, click or → opens the submenu.",
			'DropdownSubContent: a DropdownContent beside its trigger row (checkedIndex, checkedIndices, sideOffset default 6, alignOffset default -4). Its rows index from 0 again.',
		],
		flavorNote:
			'Dropdown (inline panel without a trigger), DropdownLabel, DropdownSeparator, DropdownSub, DropdownSubTrigger, DropdownSubContent, DropdownSearch and DropdownEmpty export from the same folder; MenuItem installs alongside at $lib/components/ui/menu-item. Escape inside a submenu closes just the submenu.',
	},
	field: {
		usage: `<script lang="ts">
  import {
    Field, FieldDescription, FieldError, FieldLabel,
  } from '$lib/components/ui/field';
  import { Input } from '$lib/components/ui/input';

  let error = $state('');
</script>

<Field data-invalid={!!error}>
  <FieldLabel for="email">Work email address</FieldLabel>
  <Input id="email" type="email" placeholder="you@company.com" aria-invalid={!!error} />
  <FieldDescription>We only use it to send your ticket.</FieldDescription>
  {#if error}<FieldError>{error}</FieldError>{/if}
</Field>`,
		props: [
			'Field orientation: "vertical" | "horizontal" | "responsive" (default "vertical"). Label above, beside, or beside once the FieldGroup is wide enough.',
			'Field data-invalid: boolean. Turns the label red; put aria-invalid on the control too.',
			'FieldLegend variant: "legend" | "label" (default "legend"). Section title, or label-sized for a nested fieldset.',
			'FieldLabel for: string. The id of the control it names. Wrap a whole Field in it for a choice card.',
			'FieldSeparator children: Snippet. Optional text centered on the rule.',
			'FieldError children: Snippet, or errors: Array<{ message?: string } | undefined>. Duplicates collapse, several render as a list.',
		],
	},
	input: {
		usage: `<script lang="ts">
  import { Input } from '$lib/components/ui/input';
  import { Field, FieldLabel } from '$lib/components/ui/field';

  let email = $state('');
</script>

<Field>
  <FieldLabel for="email">Work email address</FieldLabel>
  <Input id="email" type="email" placeholder="you@company.com" bind:value={email} />
</Field>`,
		props: [
			'size: "default" | "compact". Pins the field to 36px or 28px.',
			'aria-invalid: boolean. Tints the hairline red until the field is focused.',
			'disabled: boolean (default false). Dims the field and drops pointer events.',
			'value: string. Bindable (bind:value). Every native input attribute passes through: type, placeholder, oninput, onchange.',
		],
	},
	'input-copy': {
		usage: `<script lang="ts">
  import { InputCopy } from '$lib/components/ui/input-copy';
</script>

<InputCopy
  label="Install command"
  value="npx shadcn-svelte@latest add …/r/input-copy.json"
  onCopy={() => console.log('copied')}
/>`,
		props: [
			'value: string. The text to display and copy to the clipboard.',
			'label: string. Optional label displayed above the input.',
			'variant: "icon" | "button" (default "icon"). Icon-only with tooltip, or a button with a visible label.',
			'align: "right" | "left" (default "right"). Position of the copy action relative to the value.',
			'onCopy: () => void. Fires after the value is successfully copied.',
			'disabled: boolean (default false). Disables the input and the copy button.',
		],
	},
	'input-group': {
		usage: `<script lang="ts">
  import { InputGroup, InputField } from '$lib/components/ui/input-group';
  import { Search } from '@lucide/svelte';

  let value = $state('');
</script>

<InputGroup>
  <InputField index={0} label="Search" placeholder="Search teamspaces..." icon={Search} bind:value />
</InputGroup>`,
		props: [
			'InputGroup children: Snippet. One or more InputField children.',
			'index: number. Position of the field within the group (required for fluid hover).',
			'label: string. Label text above the input.',
			'labelHidden: boolean (default false). Keep the label for assistive tech but do not render it.',
			'value: string. Bindable (bind:value) input value.',
			'onChange: (value: string) => void. Optional; called when the value changes.',
			'placeholder: string. Placeholder text.',
			'icon: IconComponent. Leading icon inside the input.',
			'error: string. Error message shown below the input.',
			'disabled: boolean (default false). Disables the input.',
		],
	},
	'input-message': {
		usage: `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';

  let value = $state('');
</script>

<div class="w-full max-w-xl">
  <InputMessage bind:value onSend={(text) => console.log('send:', text)} />
</div>`,
		props: [
			'value: string. Bindable (bind:value) textarea value.',
			'onValueChange: (value: string) => void. Optional; called on every textarea change.',
			'onSend: (value: string, files: File[]) => void. Fires on Enter (without Shift) or send click, skipped when empty.',
			'placeholder: string (default "Ask me anything…"). Placeholder shown while the value is empty.',
			'size: "default" | "compact" (default from SizeProvider). Step on the size ladder.',
			'leftSlot / rightSlot: Snippet<[{ openFilePicker, files }]>. Content in the bottom action areas.',
			'files / onFilesChange: File[] / (files: File[]) => void. Controlled attachments; enables drag-and-drop and the file picker.',
			'status: "idle" | "streaming" | "submitted" | "ready" | "error". While busy (streaming, submitted), the send button becomes Stop (empty draft) or Queue (non-empty draft). The AI SDK Chat status passes straight through.',
			'suggestions: string[]. Suggested prompts listed under the action bar while the draft is empty.',
			'disabled: boolean (default false). Disables the textarea, send button, and drag-and-drop.',
			'MessageScroller: autoScroll (default true), peek (default 16), viewportClassName, label. The transcript scroller; give it a height.',
			'MessageScrollerItem.anchor: boolean (default false). Marks the start of a turn: the row glides to the top when it arrives.',
			'MessageScrollerButton / useMessageScroller(): the button back to the latest message, and { atEnd, scrollToEnd } from anywhere inside.',
		],
	},
	'radio-group': {
		usage: `<script lang="ts">
  import { RadioGroup, RadioItem } from '$lib/components/ui/radio-group';

  const options = ['Option A', 'Option B', 'Option C'];
  let selected = $state(0);
</script>

<RadioGroup selectedIndex={selected}>
  {#each options as label, i (label)}
    <RadioItem index={i} {label} selected={selected === i} onSelect={() => (selected = i)} />
  {/each}
</RadioGroup>`,
		props: [
			'RadioGroup selectedIndex: number. Index of the currently selected item.',
			'RadioGroup children: Snippet. RadioItem children.',
			'index: number. Position index within the group.',
			'label: string. Text label for the item.',
			'selected: boolean. Whether this item is selected.',
			'onSelect: () => void. Called when this item is selected.',
			'value: string. Optional value forwarded to the underlying primitive for form integration.',
		],
	},
	combobox: {
		usage: `<script lang="ts">
  import {
    Combobox, ComboboxInput, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';

  const frameworks = [{ value: 'next', label: 'Next.js' }, { value: 'astro', label: 'Astro' }];
  let value = $state('');
</script>

<Combobox items={frameworks} bind:value>
  <ComboboxInput placeholder="Select a framework" />
  <ComboboxContent>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}<ComboboxItem value={item.value}>{item.label}</ComboboxItem>{/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`,
		props: [
			'items: readonly (string | { value: string; label: string })[]. The options; a string is its own value and label.',
			'multiple: boolean (default false). Any number of picks; values become string[] and the field is ComboboxChips.',
			'value: string | string[]. Bindable (bind:value) selected value; "" means none, an array when multiple.',
			'onValueChange: (value: string | string[]) => void. Called with the pick, "" when cleared, or the array when multiple.',
			'filter: (item, query: string) => boolean. Match an item against the query. Default is case-insensitive contains on the label.',
			'onCreate: (query: string) => item | void. Adds a create row for the query when no label matches exactly.',
			'hideSelected: boolean (default false). Multiple only; picked items leave the list.',
			'disabled: boolean (default false). Disables the field and the popup.',
			'size: "default" | "compact". Pins field and popup to one size step; otherwise follows the SizeProvider.',
			'ComboboxInput variant: "bordered" | "borderless" (default "bordered"). Also takes icon, placeholder, error, clearable.',
			'ComboboxList children: Snippet<[item, index]>. Renders a ComboboxItem per match; rows get their index from the list.',
		],
	},
	select: {
		usage: `<script lang="ts">
  import { Select, SelectTrigger, SelectContent, SelectItem } from '$lib/components/ui/select';

  let value = $state('');
</script>

<Select bind:value>
  <SelectTrigger placeholder="Select a fruit" />
  <SelectContent>
    <SelectItem index={0} value="apple">Apple</SelectItem>
    <SelectItem index={1} value="banana">Banana</SelectItem>
    <SelectItem index={2} value="cherry">Cherry</SelectItem>
  </SelectContent>
</Select>`,
		props: [
			'value: string. Bindable (bind:value) selected value; or pass it with onValueChange.',
			'defaultValue: string. Uncontrolled default value.',
			'onValueChange: (value: string) => void. Called when the selected value changes.',
			'disabled: boolean (default false). Disables the entire select.',
			'name: string. Name for form submission.',
			'SelectTrigger variant: "bordered" | "borderless" (default "bordered"). Visual style of the trigger.',
			'SelectTrigger placeholder: string (default "Select…"). Text shown when no value is selected.',
			'SelectTrigger icon: IconComponent. Optional icon before the value.',
			'SelectTrigger error: string. Error message shown below the trigger.',
			'SelectItem index: number. Position within the content, required for fluid hover. SelectItem also takes value, icon, disabled.',
		],
	},
	sidebar: {
		usage: `<script lang="ts">
  import { House, Inbox } from '@lucide/svelte';
  import {
    SidebarProvider, Sidebar, SidebarContent, SidebarInset, SidebarTrigger,
    SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton,
  } from '$lib/components/ui/sidebar';
</script>

<SidebarProvider defaultOpen>
  <Sidebar side="left" variant="sidebar">
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Workspace</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem><SidebarMenuButton icon={House} isActive>Home</SidebarMenuButton></SidebarMenuItem>
          <SidebarMenuItem><SidebarMenuButton icon={Inbox}>Inbox</SidebarMenuButton></SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
  <SidebarInset><SidebarTrigger /><!-- page content --></SidebarInset>
</SidebarProvider>`,
		props: [
			'SidebarProvider open / onOpenChange: boolean / (open: boolean) => void. open is bindable (bind:open).',
			'SidebarProvider defaultOpen: boolean (default true). Uncontrolled initial state; read the sidebar_state cookie in a server load to restore it.',
			'SidebarProvider persist: boolean (default true). Write the desktop state to the sidebar_state cookie.',
			'SidebarProvider peek: "none" | "hover" | "click" (default "none"). Collapsed edge strip reveals the sidebar as a floating overlay.',
			'SidebarProvider shortcut: string | null (default "[" left, "]" right). Bare-key toggle; null disables.',
			'SidebarProvider mobileBreakpoint: number (default 768). Width below which the sidebar becomes a modal drawer.',
			'SidebarProvider width / widthMobile: string (default "16rem" / "18rem"). Rail and drawer widths.',
			'Sidebar side: "left" | "right" (default "left"). Which edge the rail lives on.',
			'Sidebar variant: "sidebar" | "floating" | "inset" (default "sidebar"). Transparent rail, floating card, or inset pairing where SidebarInset becomes the card.',
			'Sidebar collapsible: "offcanvas" | "none" (default "offcanvas"). Offcanvas slides away; none is a static column. Also: rail (boolean, default true) for the drag-resize handle, bordered (boolean, default true).',
			'SidebarMenuButton render: string | Snippet. render="a" with href for a link row; label holds the truncating text when an element follows it.',
		],
		flavorNote:
			'Installs sidebar plus sidebar-core and sidebar-menu; import everything from $lib/components/ui/sidebar. useSidebar() returns a live view: read its fields where they are used.',
	},
	slider: {
		usage: `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  let value = $state(25);
</script>

<Slider label="Volume" bind:value min={0} max={100} />

<!-- Dense design: pass size="compact" -->
<Slider size="compact" bind:value />`,
		props: [
			'value: number | [number, number]. Bindable (bind:value); an array enables range mode with two thumbs.',
			'onChange: (value: SliderValue) => void. Called on drag, click, or keyboard change.',
			'size: "default" | "compact" (default from SizeProvider). Default renders the pip/scrubber design, compact the dense design.',
			'variant: "pips" | "scrubber" (default "pips"). Default-step layout; ignored when compact renders.',
			'min: number (default 0). Minimum value.',
			'max: number (default 100). Maximum value.',
			'step: number (default 1). Step increment the thumb snaps to.',
			'steps: number[]. Discrete allowed values; min/max derive from the list and step is ignored.',
			'valuePosition: "left" | "right" | "top" | "bottom" | "tooltip" (default "left"). Where the value label renders; showValue (default true) toggles it.',
			'label: string. Accessible label, also shown as a prefix in the value display. formatValue: (v: number) => string customizes the label.',
		],
	},
	switch: {
		usage: `<script lang="ts">
  import { Switch } from '$lib/components/ui/switch';

  let checked = $state(false);
</script>

<Switch label="Notifications" {checked} onToggle={() => (checked = !checked)} />`,
		props: [
			'label: string. Text label displayed next to the switch.',
			'checked: boolean. Whether the switch is on.',
			'onToggle: () => void. Called when the switch is toggled.',
			'disabled: boolean (default false). Disables the switch.',
			'size: "default" | "compact" (default from SizeProvider). Pins the switch to one step of the size ladder.',
		],
	},
	table: {
		usage: `<script lang="ts">
  import {
    Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  } from '$lib/components/ui/table';
</script>

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
      <TableHead>Role</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow index={0}>
      <TableCell>Alice</TableCell>
      <TableCell>Engineer</TableCell>
    </TableRow>
    <TableRow index={1}>
      <TableCell>Bob</TableCell>
      <TableCell>Designer</TableCell>
    </TableRow>
  </TableBody>
</Table>`,
		props: [
			'children: Snippet. TableHeader and TableBody children.',
			'size: "default" | "compact" (default from SizeProvider). Pins the rows to one step of the size ladder.',
			'selectedIndices: number[]. Selected body rows; contiguous ones share one merged background like CheckboxGroup.',
			'TableRow.index: number. Row index for fluid hover; omit for header rows.',
			'TableRow.children: Snippet. TableCell or TableHead children.',
		],
	},
	tabs: {
		usage: `<script lang="ts">
  import { Tabs, TabsItem, TabsPanel } from '$lib/components/ui/tabs';

  const tabs = ['Teamspaces', 'Recents', 'Favorites'];
  let selected = $state(0);
</script>

<Tabs idPrefix="demo" selectedIndex={selected} onSelect={(i) => (selected = i)}>
  {#each tabs as label, i (label)}
    <TabsItem index={i} {label} />
  {/each}
</Tabs>
{#each tabs as label, i (label)}
  <TabsPanel index={i} selectedIndex={selected} idPrefix="demo">
    <p>{label} content</p>
  </TabsPanel>
{/each}`,
		props: [
			'selectedIndex: number. Index of the currently selected tab.',
			'onSelect: (index: number) => void. Called when a tab is selected.',
			'idPrefix: string. Prefix for ARIA IDs linking tabs to panels.',
			'activeLabel: boolean (default false). Only the selected tab shows its text label. Requires icons on tabs.',
			'size: "default" | "compact" (default from SizeProvider). Pins the tabs to one step of the size ladder.',
			'TabsItem.index: number. Position index within the tab list.',
			'TabsItem.label: string. Text label for the tab.',
			'TabsItem.icon: IconComponent. Icon displayed in the tab.',
			'TabsPanel.index: number. Index of this panel; rendered only when it matches selectedIndex.',
			'TabsPanel.idPrefix: string. Must match the Tabs idPrefix.',
		],
	},
	textarea: {
		usage: `<script lang="ts">
  import { Textarea } from '$lib/components/ui/textarea';
  import { Field, FieldLabel } from '$lib/components/ui/field';
</script>

<Field>
  <FieldLabel for="notes">Anything else we should know?</FieldLabel>
  <Textarea id="notes" />
</Field>`,
		props: [
			'size: "default" | "compact". Pins the text and padding to one ladder step.',
			'aria-invalid: boolean. Tints the hairline red until the field is focused.',
			'disabled: boolean (default false). Dims the field and drops pointer events.',
			'value: string. Bindable (bind:value). Every native textarea attribute passes through: placeholder, rows, oninput.',
		],
	},
	'thinking-indicator': {
		usage: `<script lang="ts">
  import { ThinkingIndicator } from '$lib/components/ui/thinking-indicator';
</script>

<ThinkingIndicator />

<!-- Text only, inline before a streamed reply -->
<ThinkingIndicator showIcon={false} />`,
		props: [
			'showIcon: boolean (default true). Show the morphing circle to infinity glyph before the label. Set false for a text-only indicator.',
			'size: "default" | "compact" (default from SizeProvider). Step on the size ladder. Wins over the surrounding SizeProvider.',
		],
	},
	'thinking-steps': {
		usage: `<script lang="ts">
  import {
    ThinkingSteps, ThinkingStepsHeader, ThinkingStepsContent,
    ThinkingStep, ThinkingStepDetails,
  } from '$lib/components/ui/thinking-steps';
</script>

<ThinkingSteps>
  <ThinkingStepsHeader />
  <ThinkingStepsContent>
    <ThinkingStep icon="search" label="Searched the web" />
    <ThinkingStep icon="globe" label="Read 3 sources">
      <ThinkingStepDetails summary="Explored 2 files" details={['Read a.svelte', 'Read b.svelte']} />
    </ThinkingStep>
    <ThinkingStep icon="check" label="Done" isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`,
		props: [
			'defaultOpen: boolean (default true). Whether the accordion starts expanded (uncontrolled).',
			'open: boolean. Bindable (bind:open) open state; or pass it with onOpenChange.',
			'onOpenChange: (open: boolean) => void. Callback when the open state changes.',
			'size: "default" | "compact" (default from SizeProvider). Step on the size ladder.',
			'ThinkingStepsHeader.children: Snippet (default "Thinking"). Header label text.',
			'ThinkingStep.label: string. Step label text.',
			'ThinkingStep.icon: IconName (default "dot"). Icon name from the icon library.',
			'ThinkingStep.status: "complete" | "active" | "pending" | "upcoming" | "error" (default "complete"). Pending steps are hidden; upcoming steps show muted; active steps shimmer; error steps turn red.',
			'ThinkingStep.meta / href: string | Snippet / string. Muted text after the label (a duration, a count), and a link target that opens in a new tab.',
			'running: boolean. The header shimmers and the list stays open while true, then closes; a manual toggle wins from then on.',
			'ThinkingStepsHeader.meta: string | Snippet. Muted text after the header label, such as "12s".',
			'ThinkingStep.isLast: boolean (default false). Hides the connector line below this step.',
			'ThinkingStepDetails.summary / details: string / string[]. Collapsed label and the detail lines rendered inside the nested accordion.',
		],
	},
	tooltip: {
		usage: `<script lang="ts">
  import { Tooltip, TooltipGroup } from '$lib/components/ui/tooltip';
</script>

<!-- children is a snippet: spread the props it receives on the trigger. -->
<Tooltip content="Save your changes">
  {#snippet children(props)}<button {...props}>Hover me</button>{/snippet}
</Tooltip>

<!-- A keystroke as a key cap, at the same height as any other tooltip. -->
<Tooltip content="Collapse" shortcut="Esc" side="right" delayDuration={0}>
  {#snippet children(props)}<button {...props} aria-label="Collapse">…</button>{/snippet}
</Tooltip>

<!-- A row of icon buttons: one bubble glides from trigger to trigger. -->
<TooltipGroup>
  <Tooltip content="Filter">{#snippet children(props)}<button {...props} aria-label="Filter">…</button>{/snippet}</Tooltip>
  <Tooltip content="Columns">{#snippet children(props)}<button {...props} aria-label="Columns">…</button>{/snippet}</Tooltip>
</TooltipGroup>`,
		props: [
			'content: string | Snippet. The content displayed inside the tooltip.',
			'children: Snippet<[props]>. The trigger: spread the props it receives on your element.',
			'shortcut: string | string[]. A keystroke shown after the label, one key cap per key. The tooltip keeps the height of one without it.',
			'side: "top" | "right" | "bottom" | "left" (default "top"). Preferred side of the trigger to render the tooltip.',
			'sideOffset: number (default 8). Distance in pixels between the tooltip and the trigger.',
			'delayDuration: number (default 200). Milliseconds to wait before showing the tooltip on hover.',
			'followCursor: "x" | "y". Track the cursor along one axis while hovering; the other axis stays anchored by side.',
			'forceOpen: boolean. True forces the tooltip open, false forces it closed, undefined uses hover and focus.',
			'onOpenChange: (open: boolean) => void. Called when the internal open state changes.',
			'class: string. Additional classes applied to the tooltip content container.',
			'contentClassName: string. Classes for the portalled element; pass a z-index utility to lift the tooltip above other fixed layers (default: the --z-tooltip step, 70).',
			'TooltipGroup.children: Snippet. The row of triggers, each in its own Tooltip, all on the same side. They share one bubble.',
			'TooltipGroup.delayDuration: number (default 200). Milliseconds to wait before the first tooltip of the group opens.',
			'TooltipGroup.skipDelayDuration: number (default 300). After a tooltip closes, the others in the group open without the delay for this many milliseconds.',
		],
	},
};
