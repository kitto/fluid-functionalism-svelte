// Ported from gpbl/react-day-picker packages/react-day-picker/src/index.ts @ v10.0.2
//
// Svelte-only item: a Svelte 5 port of DayPicker (react-day-picker / @daypicker/react 10.0.2),
// which upstream's Calendar is built on and which has no Svelte release. The date math, matchers,
// labels and formatters are DayPicker's own files, copied unchanged; DayPicker.tsx and its hooks
// are ported to runes. Not affiliated with DayPicker. See DIVERGENCES.md, "day-picker".
//
// The MIT License (MIT)
//
// Copyright (c) 2014-2026 Giampaolo Bellavite <io@gpbl.dev> and contributors
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
export { TZDate } from '@date-fns/tz';
export * from './classes/index.js';
export * from './components/custom-components.js';
export { default as DayPicker } from './DayPicker.svelte';

export * from './formatters/index.js';
export * from './helpers/index.js';
export * from './labels/index.js';
export * from './types/index.js';
export * from './UI.js';

export * from './useDayPicker.js';
export * from './utils/index.js';
