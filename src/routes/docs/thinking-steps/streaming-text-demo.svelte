<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ d26eb157 (StreamingTextDemo) -->
<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
	} from '#lib/components/ui/thinking-steps/index.js';
	import StreamingDescription from './streaming-description.svelte';
	import { statusAt, useSequencedSteps, type DemoProps } from './demos.svelte.js';

	let { playing, onFinished, onResetRef }: DemoProps = $props();

	const STREAMING_TEXT_DESCRIPTIONS = [
		'Establishing a connection to the data warehouse and streaming 2.4 million rows across 47 columns into a memory-mapped buffer. The source table spans three partitions dated from January through March, each containing roughly 800K records with nested JSON fields that need to be flattened before downstream processing can begin.',
		'Running a full schema validation pass against the canonical type definitions. Checking that all 47 columns match their expected types, verifying nullability constraints on the 12 required fields, confirming foreign key references resolve correctly against the dimension tables, and flagging any new columns that appeared since the last successful run on March 15th.',
		'Applying the full normalization pipeline: flattening nested address objects into discrete columns, deduplicating records that share the same composite key across partitions, converting all timestamps from mixed UTC and local offsets into a canonical ISO 8601 format, and running the currency conversion step for the 14 non-USD transaction currencies using the daily exchange rate snapshot.',
		"Executing 23 data quality assertions: verifying that output row counts fall within the expected 2% tolerance of the source, checking that the revenue distribution skew hasn't shifted beyond 1.5 standard deviations from the trailing 30-day average, confirming referential integrity against all five dimension tables, and ensuring that no single partition exceeds 40% of total volume which would indicate an upstream ingestion anomaly.",
		'Compressing the validated dataset into 847 Snappy-encoded Parquet files partitioned by region and date, uploading each file to the staging bucket with server-side encryption enabled, registering the new partition metadata in the Hive metastore, and triggering the downstream Airflow DAG that handles incremental merges into the production fact table.',
	];

	const TOTAL = 7; // 6 step appearances + 1 completion
	const delays = [400, 6000, 12000, 18000, 24000, 30000, 32000];
	const steps = useSequencedSteps(
		delays,
		() => playing,
		() => onFinished(),
	);
	let open = $state(true);
	let key = $state(0);

	// svelte-ignore state_referenced_locally
	onResetRef.current = () => {
		steps.reset();
		open = true;
		key += 1;
	};

	const visibleSteps = $derived(steps.fired);
	const getStatus = (i: number) => statusAt(steps.fired, TOTAL, i);

	const labels = [
		'Loading dataset',
		'Validating schema',
		'Transforming records',
		'Running quality checks',
		'Writing output',
	];
</script>

{#key key}
	<ThinkingSteps bind:open class="w-full px-8">
		<ThinkingStepsHeader />
		<ThinkingStepsContent>
			{#each labels as label, i (i)}
				<ThinkingStep showIcon={false} {label} status={getStatus(i)} isLast={visibleSteps <= i + 1}>
					<StreamingDescription
						text={STREAMING_TEXT_DESCRIPTIONS[i]}
						active={getStatus(i) === 'active'}
						done={getStatus(i) === 'complete'}
					/>
				</ThinkingStep>
			{/each}
			<ThinkingStep showIcon={false} label="Pipeline complete" status={getStatus(5)} isLast />
		</ThinkingStepsContent>
	</ThinkingSteps>
{/key}
