// Ported from mickadesign/fluid-functionalism registry/default/lib/icons-tabler.tsx @ 6c7bfa59
// Svelte: the glyphs come from @tabler/icons-svelte-runes, one module each (its barrel compiles
// every glyph), `className` is `class`, and an adapter is a component function that calls the
// glyph's own component with the props it takes (getters keep them live).

// ---------------------------------------------------------------------------
// Tabler glyphs for every slot the components look up (see icon-context).
// Pass the map to IconProvider and every component draws them:
//
//   <IconProvider icons={tablerIcons}>{children}</IconProvider>
//
// Each adapter maps the shared props (size, strokeWidth, className) onto
// what Tabler takes: strokeWidth becomes its stroke prop.
// ---------------------------------------------------------------------------

import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
import IconColorPicker from '@tabler/icons-svelte-runes/icons/color-picker';
import IconX from '@tabler/icons-svelte-runes/icons/x';
import IconCopy from '@tabler/icons-svelte-runes/icons/copy';
import IconMenu2 from '@tabler/icons-svelte-runes/icons/menu-2';
import IconPoint from '@tabler/icons-svelte-runes/icons/point';
import IconDeviceDesktop from '@tabler/icons-svelte-runes/icons/device-desktop';
import IconSun from '@tabler/icons-svelte-runes/icons/sun';
import IconMoon from '@tabler/icons-svelte-runes/icons/moon';
import IconSquare from '@tabler/icons-svelte-runes/icons/square';
import IconCircle from '@tabler/icons-svelte-runes/icons/circle';
import IconLibrary from '@tabler/icons-svelte-runes/icons/library';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconStar from '@tabler/icons-svelte-runes/icons/star';
import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
import IconSearch from '@tabler/icons-svelte-runes/icons/search';
import IconLoader2 from '@tabler/icons-svelte-runes/icons/loader-2';
import IconUsers from '@tabler/icons-svelte-runes/icons/users';
import IconLock from '@tabler/icons-svelte-runes/icons/lock';
import IconMail from '@tabler/icons-svelte-runes/icons/mail';
import IconBell from '@tabler/icons-svelte-runes/icons/bell';
import IconShield from '@tabler/icons-svelte-runes/icons/shield';
import IconPalette from '@tabler/icons-svelte-runes/icons/palette';
import IconBulb from '@tabler/icons-svelte-runes/icons/bulb';
import IconRocket from '@tabler/icons-svelte-runes/icons/rocket';
import IconHeart from '@tabler/icons-svelte-runes/icons/heart';
import IconBrush from '@tabler/icons-svelte-runes/icons/brush';
import IconBrain from '@tabler/icons-svelte-runes/icons/brain';
import IconGlobe from '@tabler/icons-svelte-runes/icons/globe';
import IconUser from '@tabler/icons-svelte-runes/icons/user';
import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
import IconLink from '@tabler/icons-svelte-runes/icons/link';
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
import IconPlayerPlay from '@tabler/icons-svelte-runes/icons/player-play';
import IconPlayerPause from '@tabler/icons-svelte-runes/icons/player-pause';
import IconHome from '@tabler/icons-svelte-runes/icons/home';
import IconMessageCircle from '@tabler/icons-svelte-runes/icons/message-circle';
import IconInbox from '@tabler/icons-svelte-runes/icons/inbox';
import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
import IconResize from '@tabler/icons-svelte-runes/icons/resize';
import IconPlayerSkipForward from '@tabler/icons-svelte-runes/icons/player-skip-forward';
import IconCornerDownRight from '@tabler/icons-svelte-runes/icons/corner-down-right';
import IconCornerDownLeft from '@tabler/icons-svelte-runes/icons/corner-down-left';
import IconLayoutSidebar from '@tabler/icons-svelte-runes/icons/layout-sidebar';
import IconLayoutSidebarRight from '@tabler/icons-svelte-runes/icons/layout-sidebar-right';
import IconSelector from '@tabler/icons-svelte-runes/icons/selector';
import IconDots from '@tabler/icons-svelte-runes/icons/dots';
import IconDotsVertical from '@tabler/icons-svelte-runes/icons/dots-vertical';
import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
import IconFolder from '@tabler/icons-svelte-runes/icons/folder';
import IconAdjustmentsHorizontal from '@tabler/icons-svelte-runes/icons/adjustments-horizontal';
import IconInfoCircle from '@tabler/icons-svelte-runes/icons/info-circle';
import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
import IconFile from '@tabler/icons-svelte-runes/icons/file';
import IconMinus from '@tabler/icons-svelte-runes/icons/minus';
import IconArrowsDiagonal from '@tabler/icons-svelte-runes/icons/arrows-diagonal';
import IconArrowsDiagonalMinimize2 from '@tabler/icons-svelte-runes/icons/arrows-diagonal-minimize-2';
import IconGripVertical from '@tabler/icons-svelte-runes/icons/grip-vertical';
import IconTag from '@tabler/icons-svelte-runes/icons/tag';
import IconFilter from '@tabler/icons-svelte-runes/icons/filter';
import type { Component } from 'svelte';
import type { IconComponent, IconName } from '#lib/icon-context/index.js';

// Tabler: `strokeWidth` → `stroke` prop
function tabler(
	Icon: Component<{ size?: number | string; stroke?: number | string; class?: string }>,
): IconComponent {
	return function TablerAdapter(internals, props) {
		return Icon(internals, {
			get size() {
				return props.size;
			},
			get stroke() {
				return props.strokeWidth;
			},
			get class() {
				return props.class;
			},
		});
	};
}

export const tablerIcons: Record<IconName, IconComponent> = {
	'chevron-right': tabler(IconChevronRight),
	'chevron-down': tabler(IconChevronDown),
	pipette: tabler(IconColorPicker),
	x: tabler(IconX),
	copy: tabler(IconCopy),
	menu: tabler(IconMenu2),
	dot: tabler(IconPoint),
	monitor: tabler(IconDeviceDesktop),
	sun: tabler(IconSun),
	moon: tabler(IconMoon),
	'rectangle-horizontal': tabler(IconSquare),
	circle: tabler(IconCircle),
	square: tabler(IconSquare),
	'square-library': tabler(IconLibrary),
	clock: tabler(IconClock),
	star: tabler(IconStar),
	settings: tabler(IconSettings),
	plus: tabler(IconPlus),
	'arrow-left': tabler(IconArrowLeft),
	'arrow-right': tabler(IconArrowRight),
	'arrow-up': tabler(IconArrowUp),
	'arrow-down': tabler(IconArrowDown),
	search: tabler(IconSearch),
	loader: tabler(IconLoader2),
	users: tabler(IconUsers),
	lock: tabler(IconLock),
	mail: tabler(IconMail),
	bell: tabler(IconBell),
	shield: tabler(IconShield),
	palette: tabler(IconPalette),
	lightbulb: tabler(IconBulb),
	rocket: tabler(IconRocket),
	heart: tabler(IconHeart),
	paintbrush: tabler(IconBrush),
	brain: tabler(IconBrain),
	globe: tabler(IconGlobe),
	user: tabler(IconUser),
	image: tabler(IconPhoto),
	link: tabler(IconLink),
	check: tabler(IconCheck),
	'rotate-ccw': tabler(IconRotate2),
	play: tabler(IconPlayerPlay),
	pause: tabler(IconPlayerPause),
	home: tabler(IconHome),
	'message-circle': tabler(IconMessageCircle),
	inbox: tabler(IconInbox),
	pencil: tabler(IconPencil),
	scaling: tabler(IconResize),
	'skip-forward': tabler(IconPlayerSkipForward),
	'corner-down-right': tabler(IconCornerDownRight),
	'corner-down-left': tabler(IconCornerDownLeft),
	'panel-left': tabler(IconLayoutSidebar),
	'panel-right': tabler(IconLayoutSidebarRight),
	'chevrons-up-down': tabler(IconSelector),
	'more-horizontal': tabler(IconDots),
	'more-vertical': tabler(IconDotsVertical),
	calendar: tabler(IconCalendar),
	folder: tabler(IconFolder),
	'sliders-horizontal': tabler(IconAdjustmentsHorizontal),
	info: tabler(IconInfoCircle),
	'circle-alert': tabler(IconAlertCircle),
	file: tabler(IconFile),
	minus: tabler(IconMinus),
	maximize: tabler(IconArrowsDiagonal),
	minimize: tabler(IconArrowsDiagonalMinimize2),
	'grip-vertical': tabler(IconGripVertical),
	tag: tabler(IconTag),
	filter: tabler(IconFilter),
};
