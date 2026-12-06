// Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 033f95e7 (previewMap)
// Svelte: one component per preview.
import type { Component } from 'svelte';
import AccordionPreview from './accordion-preview.svelte';
import AskUserQuestionsPreview from './ask-user-questions-preview.svelte';
import BadgePreview from './badge-preview.svelte';
import BannerPreview from './banner-preview.svelte';
import BreadcrumbPreview from './breadcrumb-preview.svelte';
import ButtonPreview from './button-preview.svelte';
import CalendarPreview from './calendar-preview.svelte';
import DatePickerPreview from './date-picker-preview.svelte';
import CardPreview from './card-preview.svelte';
import CarouselDotsPreview from './carousel-dots-preview.svelte';
import ChatMessagePreview from './chat-message-preview.svelte';
import ColorPickerPreview from './color-picker-preview.svelte';
import CheckboxPreview from './checkbox-preview.svelte';
import ComboboxPreview from './combobox-preview.svelte';
import CommandMenuPreview from './command-menu-preview.svelte';
import DataTablePreview from './data-table-preview.svelte';
import DialogPreview from './dialog-preview.svelte';
import DropdownPreview from './dropdown-preview.svelte';
import InputCopyPreview from './input-copy-preview.svelte';
import InputMessagePreview from './input-message-preview.svelte';
import InputGroupPreview from './input-group-preview.svelte';
import RadioGroupPreview from './radio-group-preview.svelte';
import SelectPreview from './select-preview.svelte';
import SidebarPreview from './sidebar-preview.svelte';
import SliderPreview from './slider-preview.svelte';
import SwitchPreview from './switch-preview.svelte';
import TablePreview from './table-preview.svelte';
import TabsPreview from './tabs-preview.svelte';
import ThinkingIndicatorPreview from './thinking-indicator-preview.svelte';
import ThinkingStepsPreview from './thinking-steps-preview.svelte';
import TooltipPreview from './tooltip-preview.svelte';

export const previewMap: Record<string, Component> = {
	'input-message': InputMessagePreview,
	banner: BannerPreview,
	'chat-message': ChatMessagePreview,
	sidebar: SidebarPreview,
	calendar: CalendarPreview,
	'date-picker': DatePickerPreview,
	card: CardPreview,
	'color-picker': ColorPickerPreview,
	accordion: AccordionPreview,
	'ask-user-questions': AskUserQuestionsPreview,
	badge: BadgePreview,
	breadcrumb: BreadcrumbPreview,
	'carousel-dots': CarouselDotsPreview,
	button: ButtonPreview,
	'checkbox-group': CheckboxPreview,
	combobox: ComboboxPreview,
	'command-menu': CommandMenuPreview,
	dialog: DialogPreview,
	dropdown: DropdownPreview,
	'input-copy': InputCopyPreview,
	'input-group': InputGroupPreview,
	'radio-group': RadioGroupPreview,
	select: SelectPreview,
	slider: SliderPreview,
	switch: SwitchPreview,
	table: TablePreview,
	'data-table': DataTablePreview,
	tabs: TabsPreview,
	'thinking-indicator': ThinkingIndicatorPreview,
	'thinking-steps': ThinkingStepsPreview,
	tooltip: TooltipPreview,
};
