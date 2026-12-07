// Page lists shared by the visual check (scripts/visual-check.mjs) and the motion sweep
// (scripts/motion-sweep.mjs).

// Previews that keep moving on their own, so no two screenshots of one agree, on either site:
// a scripted cursor that loops while the preview is on screen, the thinking glyph's
// endless morph, and the carousel pill filling on autoplay.
export const LIVE = [
	'/docs/fluid-hover Blink or glide',
	'/docs/thinking-indicator Basic',
	'/docs/carousel-dots Autoplay',
	// Streamed steps that play while the preview is on screen.
	'/docs/thinking-steps Streaming',
	'/docs/thinking-steps Streaming Text',
	'/docs/thinking-steps With Images',
	'/docs/thinking-steps Full Example',
	// A reply paused mid-think: its ThinkingIndicator cycles through its words.
	'/docs/input-message Queued messages',
	// One preview of a section, by its index: the weight demo's scripted cursor loops, and the
	// steady-numbers count climbs and starts over, while each is on screen.
	'/docs/typography 5 tweaks 0',
	'/docs/typography 5 tweaks 1',
	// Each example's scripted cursor plays the generic side, then the skill side, on a loop.
	'/docs/skill Examples',
];

// Pages whose previews draw today's month (calendars), so a recording matches only on the day
// it was made: both sites prerender today at build time, and a faked clock would fail their
// hydration. CI records and compares on one day; a local recording from another day reports
// these previews as DATED instead of comparing them.
export const DATED = ['/docs/calendar', '/docs/date-picker'];

// Upstream's sections this site leaves out for now, as "<path> <heading>".
export const PENDING = [
	// The playgrounds are not in version 1.
	'/docs/button Playground',
	'/docs/dropdown Playground',
	'/docs/ask-user-questions Playground',
	'/docs/card Playground',
	'/docs/banner Playground',
	'/docs/breadcrumb Playground',
	'/docs/accordion Playground',
	'/docs/combobox Playground',
	'/docs/input-message Playground',
	'/docs/calendar Playground',
	'/docs/date-picker Playground',
	'/docs/command-menu Playground',
	'/docs/data-table Playground',
	'/docs/sidebar Playground',
	// PENDING(highlight): the site has no Shiki highlighter yet.
	'/docs/code-block Highlighted',
];
