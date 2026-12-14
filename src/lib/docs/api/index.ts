// Ported from mickadesign/fluid-functionalism lib/docs/api/index.ts @ d26eb157
// Every doc page's API reference, keyed by page slug. One module per page
// (lib/docs/api/<slug>.ts).
// Svelte: the pages this site has (and field, for the DataTable rows); `sizes` waits for its page.
import type { ApiTable } from './types.js';
import { apiReference as accordionApi } from './accordion.js';
import { apiReference as askUserQuestionsApi } from './ask-user-questions.js';
import { apiReference as badgeApi } from './badge.js';
import { apiReference as bannerApi } from './banner.js';
import { apiReference as breadcrumbApi } from './breadcrumb.js';
import { apiReference as buttonApi } from './button.js';
import { apiReference as calendarApi } from './calendar.js';
import { apiReference as cardApi } from './card.js';
import { apiReference as carouselDotsApi } from './carousel-dots.js';
import { apiReference as chatMessageApi } from './chat-message.js';
import { apiReference as checkboxGroupApi } from './checkbox-group.js';
import { apiReference as checkboxApi } from './checkbox.js';
import { apiReference as codeBlockApi } from './code-block.js';
import { apiReference as colorPickerApi } from './color-picker.js';
import { apiReference as comboboxApi } from './combobox.js';
import { apiReference as commandMenuApi } from './command-menu.js';
import { apiReference as contextMenuApi } from './context-menu.js';
import { apiReference as dataTableApi } from './data-table.js';
import { apiReference as datePickerApi } from './date-picker.js';
import { apiReference as dialogApi } from './dialog.js';
import { apiReference as dropdownApi } from './dropdown.js';
import { apiReference as fieldApi } from './field.js';
import { apiReference as fluidHoverApi } from './fluid-hover.js';
import { apiReference as inputCopyApi } from './input-copy.js';
import { apiReference as inputGroupApi } from './input-group.js';
import { apiReference as inputMessageApi } from './input-message.js';
import { apiReference as inputApi } from './input.js';
import { apiReference as radioGroupApi } from './radio-group.js';
import { apiReference as revealApi } from './reveal.js';
import { apiReference as scrollbarsApi } from './scrollbars.js';
import { apiReference as selectApi } from './select.js';
import { apiReference as sidebarApi } from './sidebar.js';
import { apiReference as sliderApi } from './slider.js';
import { apiReference as switchApi } from './switch.js';
import { apiReference as tableApi } from './table.js';
import { apiReference as tabsApi } from './tabs.js';
import { apiReference as textareaApi } from './textarea.js';
import { apiReference as thinkingIndicatorApi } from './thinking-indicator.js';
import { apiReference as thinkingStepsApi } from './thinking-steps.js';
import { apiReference as tooltipApi } from './tooltip.js';

export const API_REFERENCE: Record<string, ApiTable[]> = {
	accordion: accordionApi,
	'ask-user-questions': askUserQuestionsApi,
	badge: badgeApi,
	banner: bannerApi,
	breadcrumb: breadcrumbApi,
	button: buttonApi,
	calendar: calendarApi,
	card: cardApi,
	'carousel-dots': carouselDotsApi,
	'chat-message': chatMessageApi,
	'checkbox-group': checkboxGroupApi,
	checkbox: checkboxApi,
	'code-block': codeBlockApi,
	'color-picker': colorPickerApi,
	combobox: comboboxApi,
	'command-menu': commandMenuApi,
	'context-menu': contextMenuApi,
	'data-table': dataTableApi,
	'date-picker': datePickerApi,
	dialog: dialogApi,
	dropdown: dropdownApi,
	field: fieldApi,
	'fluid-hover': fluidHoverApi,
	'input-copy': inputCopyApi,
	'input-group': inputGroupApi,
	'input-message': inputMessageApi,
	input: inputApi,
	'radio-group': radioGroupApi,
	reveal: revealApi,
	scrollbars: scrollbarsApi,
	select: selectApi,
	sidebar: sidebarApi,
	slider: sliderApi,
	switch: switchApi,
	table: tableApi,
	tabs: tabsApi,
	textarea: textareaApi,
	'thinking-indicator': thinkingIndicatorApi,
	'thinking-steps': thinkingStepsApi,
	tooltip: tooltipApi,
};
