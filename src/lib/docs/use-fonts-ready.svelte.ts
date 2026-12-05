// Ported from mickadesign/fluid-functionalism lib/docs/use-fonts-ready.ts @ 033f95e7
// Svelte: a getter. There is no transition to land the rows in; they land on the next update.

/**
 * False on the server and at first paint, true once the page's fonts have
 * loaded. A docs demo holds its table on skeleton rows until then: the
 * server can't know the fonts or the box its columns will be measured in,
 * so rows it sent shift once the page hydrates (a column 100px narrower, a
 * table 160px shorter, and everything under it moving up).
 */
export function useFontsReady(): () => boolean {
	let ready = $state(false);
	$effect(() => {
		let live = true;
		const land = () => {
			if (live) ready = true;
		};
		if (document.fonts) document.fonts.ready.then(land, land);
		else land();
		return () => {
			live = false;
		};
	});
	return () => ready;
}
