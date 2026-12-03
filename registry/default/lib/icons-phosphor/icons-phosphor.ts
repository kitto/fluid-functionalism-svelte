// Ported from mickadesign/fluid-functionalism registry/default/lib/icons-phosphor.tsx @ 6c7bfa59
// Svelte: the glyphs come from phosphor-svelte (its `…Icon` names; the bare names are deprecated
// there), one module each (its barrel compiles every glyph), `className` is `class`, and an adapter
// is a component function that calls the glyph's own component with the props it takes (getters
// keep them live).

// ---------------------------------------------------------------------------
// Phosphor glyphs for every slot the components look up (see icon-context).
// Pass the map to IconProvider and every component draws them:
//
//   <IconProvider icons={phosphorIcons}>{children}</IconProvider>
//
// Each adapter maps the shared props (size, strokeWidth, className) onto
// what Phosphor takes. Phosphor draws filled paths per weight, so strokeWidth
// picks a weight instead of a stroke.
// ---------------------------------------------------------------------------

import PhCaretRight from 'phosphor-svelte/lib/CaretRightIcon';
import PhCaretDown from 'phosphor-svelte/lib/CaretDownIcon';
import PhEyedropper from 'phosphor-svelte/lib/EyedropperIcon';
import PhX from 'phosphor-svelte/lib/XIcon';
import PhCopy from 'phosphor-svelte/lib/CopyIcon';
import PhList from 'phosphor-svelte/lib/ListIcon';
import PhDotOutline from 'phosphor-svelte/lib/DotOutlineIcon';
import PhMonitor from 'phosphor-svelte/lib/MonitorIcon';
import PhSun from 'phosphor-svelte/lib/SunIcon';
import PhMoon from 'phosphor-svelte/lib/MoonIcon';
import PhRectangle from 'phosphor-svelte/lib/RectangleIcon';
import PhCircle from 'phosphor-svelte/lib/CircleIcon';
import PhSquare from 'phosphor-svelte/lib/SquareIcon';
import PhBooks from 'phosphor-svelte/lib/BooksIcon';
import PhClock from 'phosphor-svelte/lib/ClockIcon';
import PhStar from 'phosphor-svelte/lib/StarIcon';
import PhGear from 'phosphor-svelte/lib/GearIcon';
import PhPlus from 'phosphor-svelte/lib/PlusIcon';
import PhArrowLeft from 'phosphor-svelte/lib/ArrowLeftIcon';
import PhArrowRight from 'phosphor-svelte/lib/ArrowRightIcon';
import PhArrowUp from 'phosphor-svelte/lib/ArrowUpIcon';
import PhArrowDown from 'phosphor-svelte/lib/ArrowDownIcon';
import PhMagnifyingGlass from 'phosphor-svelte/lib/MagnifyingGlassIcon';
import PhSpinner from 'phosphor-svelte/lib/SpinnerIcon';
import PhUsers from 'phosphor-svelte/lib/UsersIcon';
import PhLock from 'phosphor-svelte/lib/LockIcon';
import PhEnvelope from 'phosphor-svelte/lib/EnvelopeIcon';
import PhBell from 'phosphor-svelte/lib/BellIcon';
import PhShield from 'phosphor-svelte/lib/ShieldIcon';
import PhPalette from 'phosphor-svelte/lib/PaletteIcon';
import PhLightbulb from 'phosphor-svelte/lib/LightbulbIcon';
import PhRocket from 'phosphor-svelte/lib/RocketIcon';
import PhHeart from 'phosphor-svelte/lib/HeartIcon';
import PhPaintBrush from 'phosphor-svelte/lib/PaintBrushIcon';
import PhBrain from 'phosphor-svelte/lib/BrainIcon';
import PhGlobe from 'phosphor-svelte/lib/GlobeIcon';
import PhUser from 'phosphor-svelte/lib/UserIcon';
import PhImage from 'phosphor-svelte/lib/ImageIcon';
import PhLink from 'phosphor-svelte/lib/LinkIcon';
import PhCheck from 'phosphor-svelte/lib/CheckIcon';
import PhRotateCcw from 'phosphor-svelte/lib/ArrowCounterClockwiseIcon';
import PhPlay from 'phosphor-svelte/lib/PlayIcon';
import PhPause from 'phosphor-svelte/lib/PauseIcon';
import PhHouse from 'phosphor-svelte/lib/HouseIcon';
import PhChatCircle from 'phosphor-svelte/lib/ChatCircleIcon';
import PhTray from 'phosphor-svelte/lib/TrayIcon';
import PhPencil from 'phosphor-svelte/lib/PencilIcon';
import PhResize from 'phosphor-svelte/lib/ResizeIcon';
import PhSkipForward from 'phosphor-svelte/lib/SkipForwardIcon';
import PhArrowElbowDownRight from 'phosphor-svelte/lib/ArrowElbowDownRightIcon';
import PhArrowElbowDownLeft from 'phosphor-svelte/lib/ArrowElbowDownLeftIcon';
import PhSidebarSimple from 'phosphor-svelte/lib/SidebarSimpleIcon';
import PhCaretUpDown from 'phosphor-svelte/lib/CaretUpDownIcon';
import PhDotsThree from 'phosphor-svelte/lib/DotsThreeIcon';
import PhDotsThreeVertical from 'phosphor-svelte/lib/DotsThreeVerticalIcon';
import PhSlidersHorizontal from 'phosphor-svelte/lib/SlidersHorizontalIcon';
import PhInfo from 'phosphor-svelte/lib/InfoIcon';
import PhWarningCircle from 'phosphor-svelte/lib/WarningCircleIcon';
import PhFile from 'phosphor-svelte/lib/FileIcon';
import PhMinus from 'phosphor-svelte/lib/MinusIcon';
import PhArrowsOutSimple from 'phosphor-svelte/lib/ArrowsOutSimpleIcon';
import PhArrowsInSimple from 'phosphor-svelte/lib/ArrowsInSimpleIcon';
import PhDotsSixVertical from 'phosphor-svelte/lib/DotsSixVerticalIcon';
import PhTag from 'phosphor-svelte/lib/TagIcon';
import PhFunnelSimple from 'phosphor-svelte/lib/FunnelSimpleIcon';
import PhCalendarBlank from 'phosphor-svelte/lib/CalendarBlankIcon';
import PhFolderSimple from 'phosphor-svelte/lib/FolderSimpleIcon';
import type { Component } from 'svelte';
import type { IconComponent, IconComponentProps, IconName } from '#lib/icon-context/index.js';

// Phosphor: uses filled paths per weight variant, not CSS stroke.
// Map numeric strokeWidth → discrete weight prop.
type PhosphorWeight = 'thin' | 'light' | 'regular' | 'bold';
type PhosphorIcon = Component<{ size?: number | string; weight?: PhosphorWeight; class?: string }>;
const weightOf = ({ strokeWidth }: IconComponentProps): PhosphorWeight =>
	strokeWidth != null && strokeWidth >= 1.75 ? 'regular' : 'light';
function phosphor(Icon: PhosphorIcon): IconComponent {
	return function PhosphorAdapter(internals, props) {
		return Icon(internals, {
			get size() {
				return props.size;
			},
			get weight() {
				return weightOf(props);
			},
			get class() {
				return props.class;
			},
		});
	};
}

// Phosphor ships no right-hand sidebar glyph — mirror the left one.
function phosphorFlipped(Icon: PhosphorIcon): IconComponent {
	return function PhosphorFlippedAdapter(internals, props) {
		return Icon(internals, {
			get size() {
				return props.size;
			},
			get weight() {
				return weightOf(props);
			},
			get class() {
				return `-scale-x-100 ${props.class ?? ''}`;
			},
		});
	};
}

export const phosphorIcons: Record<IconName, IconComponent> = {
	'chevron-right': phosphor(PhCaretRight),
	'chevron-down': phosphor(PhCaretDown),
	pipette: phosphor(PhEyedropper),
	x: phosphor(PhX),
	copy: phosphor(PhCopy),
	menu: phosphor(PhList),
	dot: phosphor(PhDotOutline),
	monitor: phosphor(PhMonitor),
	sun: phosphor(PhSun),
	moon: phosphor(PhMoon),
	'rectangle-horizontal': phosphor(PhRectangle),
	circle: phosphor(PhCircle),
	square: phosphor(PhSquare),
	'square-library': phosphor(PhBooks),
	clock: phosphor(PhClock),
	star: phosphor(PhStar),
	settings: phosphor(PhGear),
	plus: phosphor(PhPlus),
	'arrow-left': phosphor(PhArrowLeft),
	'arrow-right': phosphor(PhArrowRight),
	'arrow-up': phosphor(PhArrowUp),
	'arrow-down': phosphor(PhArrowDown),
	search: phosphor(PhMagnifyingGlass),
	loader: phosphor(PhSpinner),
	users: phosphor(PhUsers),
	lock: phosphor(PhLock),
	mail: phosphor(PhEnvelope),
	bell: phosphor(PhBell),
	shield: phosphor(PhShield),
	palette: phosphor(PhPalette),
	lightbulb: phosphor(PhLightbulb),
	rocket: phosphor(PhRocket),
	heart: phosphor(PhHeart),
	paintbrush: phosphor(PhPaintBrush),
	brain: phosphor(PhBrain),
	globe: phosphor(PhGlobe),
	user: phosphor(PhUser),
	image: phosphor(PhImage),
	link: phosphor(PhLink),
	check: phosphor(PhCheck),
	'rotate-ccw': phosphor(PhRotateCcw),
	play: phosphor(PhPlay),
	pause: phosphor(PhPause),
	home: phosphor(PhHouse),
	'message-circle': phosphor(PhChatCircle),
	inbox: phosphor(PhTray),
	pencil: phosphor(PhPencil),
	scaling: phosphor(PhResize),
	'skip-forward': phosphor(PhSkipForward),
	'corner-down-right': phosphor(PhArrowElbowDownRight),
	'corner-down-left': phosphor(PhArrowElbowDownLeft),
	'panel-left': phosphor(PhSidebarSimple),
	'panel-right': phosphorFlipped(PhSidebarSimple),
	'chevrons-up-down': phosphor(PhCaretUpDown),
	'more-horizontal': phosphor(PhDotsThree),
	'more-vertical': phosphor(PhDotsThreeVertical),
	calendar: phosphor(PhCalendarBlank),
	folder: phosphor(PhFolderSimple),
	'sliders-horizontal': phosphor(PhSlidersHorizontal),
	info: phosphor(PhInfo),
	'circle-alert': phosphor(PhWarningCircle),
	file: phosphor(PhFile),
	minus: phosphor(PhMinus),
	maximize: phosphor(PhArrowsOutSimple),
	minimize: phosphor(PhArrowsInSimple),
	'grip-vertical': phosphor(PhDotsSixVertical),
	tag: phosphor(PhTag),
	filter: phosphor(PhFunnelSimple),
};
