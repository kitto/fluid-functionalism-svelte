// Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ d26eb157 (useSequencedSteps, DemoProps)
import type { StepStatus } from '#lib/components/ui/thinking-steps/index.js';

// ─── Sequenced timer hook with pause/resume ─────────────────────────────────

/**
 * Fires callbacks at scheduled times, with pause/resume support.
 * `delays` is an array of absolute ms from start (e.g. [400, 1800, 3200]).
 * Returns the current "step" index (how many have fired).
 */
export function useSequencedSteps(
	delays: number[],
	playing: () => boolean,
	onFinished?: () => void,
) {
	let fired = $state(0);
	let elapsed = 0; // total elapsed ms when paused
	let start = 0; // Date.now() when last resumed
	let timer: ReturnType<typeof setTimeout> | undefined;

	const total = delays.length;

	// Detect completion in a separate effect to avoid setState-during-render
	$effect(() => {
		if (fired >= total && total > 0) {
			onFinished?.();
		}
	});

	// Schedule next unfired step
	$effect(() => {
		if (!playing() || fired >= total) return;

		const now = Date.now();
		start = now;
		const target = delays[fired];
		const wait = Math.max(0, target - elapsed);

		timer = setTimeout(() => {
			elapsed = target;
			fired += 1;
		}, wait);

		return () => {
			// On pause or unmount: accumulate elapsed time
			clearTimeout(timer);
			elapsed += Date.now() - start;
		};
	});

	// Reset function
	const reset = () => {
		clearTimeout(timer);
		elapsed = 0;
		fired = 0;
	};

	return {
		get fired() {
			return fired;
		},
		reset,
	};
}

// ─── Interactive Demos ──────────────────────────────────────────────────────

export interface DemoProps {
	playing: boolean;
	onFinished: () => void;
	onResetRef: { current: (() => void) | null };
}

/** Each demo's step statuses: done, the one running, and the ones not yet started. */
export function statusAt(fired: number, total: number, i: number): StepStatus {
	if (fired >= total) return 'complete';
	return i < fired - 1 ? 'complete' : i === fired - 1 ? 'active' : 'pending';
}
