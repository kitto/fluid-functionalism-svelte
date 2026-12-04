// Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples are Svelte, and live outside the page because Vite's dependency scan
// reads import lines out of a .svelte file's script as text, strings included.

export const basicCode = `<script lang="ts">
  import {
    ThinkingSteps, ThinkingStepsHeader, ThinkingStepsContent,
    ThinkingStep, ThinkingStepDetails, ThinkingStepSources, ThinkingStepSource,
  } from '$lib/components/ui/thinking-steps';
</script>

<ThinkingSteps>
  <ThinkingStepsHeader />
  <ThinkingStepsContent>
    <ThinkingStep icon="search" label="Searched the web" />
    <ThinkingStep icon="globe" label="Read 3 sources">
      <ThinkingStepDetails
        summary="Explored 6 files"
        details={[
          'Read accordion.tsx',
          'Read icon-context.tsx',
          'Read badge.tsx',
          'Read use-fluid-hover.ts',
          'Read components.ts',
          'Read postbuild-registry.mjs',
        ]}
      />
    </ThinkingStep>
    <ThinkingStep icon="check" label="Done" isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;

export const minimalCode = `<!-- Two dots — the simplest possible usage. -->
<ThinkingSteps>
  <ThinkingStepsHeader />
  <ThinkingStepsContent>
    <ThinkingStep showIcon={false} label="Ran a command" />
    <ThinkingStep showIcon={false} label="Done" isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;

export const streamingCode = `<script lang="ts">
  import type { StepStatus } from '$lib/components/ui/thinking-steps';

  const TOTAL = 4;
  let visibleSteps = $state(0);
  let open = $state(true);

  $effect(() => {
    const timers = [
      setTimeout(() => (visibleSteps = 1), 400),
      setTimeout(() => (visibleSteps = 2), 1800),
      setTimeout(() => (visibleSteps = 3), 3200),
      setTimeout(() => (visibleSteps = 4), 4200),
      setTimeout(() => (visibleSteps = TOTAL + 1), 5200),
    ];
    return () => timers.forEach(clearTimeout);
  });

  const getStatus = (i: number): StepStatus => {
    if (visibleSteps > TOTAL) return 'complete';
    return i < visibleSteps - 1 ? 'complete'
      : i === visibleSteps - 1 ? 'active' : 'pending';
  };
</script>

<ThinkingSteps bind:open>
  <ThinkingStepsHeader />
  <ThinkingStepsContent>
    <ThinkingStep icon="search"
      label="Searching for micka.design"
      status={getStatus(0)} isLast={visibleSteps <= 1}>
      {#if visibleSteps > 1}
        <ThinkingStepSources>
          <ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
          <ThinkingStepSource delay={0.1}>google.com</ThinkingStepSource>
          <ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
        </ThinkingStepSources>
      {/if}
    </ThinkingStep>
    <ThinkingStep icon="globe"
      label="Reading sources"
      status={getStatus(1)} isLast={visibleSteps <= 2} />
    <ThinkingStep icon="brain"
      label="Analyzing portfolio"
      status={getStatus(2)} isLast={visibleSteps <= 3} />
    <ThinkingStep icon="check"
      label="Complete" status={getStatus(3)} isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;

export const streamingTextCode = `<!-- Dot mode with long descriptions — text-only, no sources or details. -->
<ThinkingSteps bind:open>
  <ThinkingStepsHeader />
  <ThinkingStepsContent>
    <ThinkingStep showIcon={false}
      label="Loading dataset"
      description="Establishing a connection to the data warehouse and streaming
        2.4 million rows across 47 columns into a memory-mapped buffer.
        The source table spans three partitions dated from January
        through March, each containing roughly 800K records with nested
        JSON fields that need to be flattened before downstream
        processing can begin."
      status={getStatus(0)} />
    <ThinkingStep showIcon={false}
      label="Validating schema"
      description="Running a full schema validation pass against the canonical
        type definitions. Checking that all 47 columns match their
        expected types, verifying nullability constraints on the 12
        required fields, confirming foreign key references resolve
        correctly against the dimension tables, and flagging any new
        columns that appeared since the last successful run."
      status={getStatus(1)} />
    <ThinkingStep showIcon={false}
      label="Transforming records"
      description="Applying the full normalization pipeline: flattening nested
        address objects into discrete columns, deduplicating records
        that share the same composite key across partitions, converting
        all timestamps from mixed UTC and local offsets into canonical
        ISO 8601 format, and running the currency conversion step for
        the 14 non-USD transaction currencies."
      status={getStatus(2)} />
    <ThinkingStep showIcon={false}
      label="Running quality checks"
      description="Executing 23 data quality assertions: verifying output row
        counts fall within the expected 2% tolerance, checking revenue
        distribution skew against the trailing 30-day average,
        confirming referential integrity against all five dimension
        tables, and ensuring no single partition exceeds 40% of total
        volume."
      status={getStatus(3)} />
    <ThinkingStep showIcon={false}
      label="Writing output"
      description="Compressing the validated dataset into 847 Snappy-encoded
        Parquet files partitioned by region and date, uploading each
        file to the staging bucket with server-side encryption,
        registering partition metadata in the Hive metastore, and
        triggering the downstream Airflow DAG for incremental merges
        into the production fact table."
      status={getStatus(4)} />
    <ThinkingStep showIcon={false}
      label="Pipeline complete"
      status={getStatus(5)} isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;

export const withImagesCode = `<!-- Steps with inline images using ThinkingStepImage. -->
<ThinkingSteps bind:open>
  <ThinkingStepsHeader>Vision Agent</ThinkingStepsHeader>
  <ThinkingStepsContent>
    <ThinkingStep icon="search"
      label="Searching for reference"
      status={getStatus(0)} isLast={visibleSteps <= 1} />
    <ThinkingStep icon="image"
      label="Found screenshot"
      status={getStatus(1)} isLast={visibleSteps <= 2}>
      <ThinkingStepImage src="/og.png" caption="Homepage screenshot" />
    </ThinkingStep>
    <ThinkingStep icon="brain"
      label="Analyzing layout"
      description="Inspecting spacing, typography scale, and color usage."
      status={getStatus(2)} isLast={visibleSteps <= 3} />
    <ThinkingStep icon="check"
      label="Analysis complete"
      status={getStatus(3)} isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;

export const fullCode = `<!-- Kitchen sink: sources, details, descriptions, images, custom header. -->
<ThinkingSteps bind:open>
  <ThinkingStepsHeader>Research Agent</ThinkingStepsHeader>
  <ThinkingStepsContent>
    <ThinkingStep icon="search" label="Searching profiles"
      status={getStatus(0)} isLast={visibleSteps <= 1}>
      <ThinkingStepSources>
        <ThinkingStepSource>x.com</ThinkingStepSource>
        <ThinkingStepSource>instagram.com</ThinkingStepSource>
        <ThinkingStepSource>github.com</ThinkingStepSource>
      </ThinkingStepSources>
    </ThinkingStep>
    <ThinkingStep icon="image" label="Found profile photo"
      description="micka.design profile from x.com"
      status={getStatus(1)} isLast={visibleSteps <= 2}>
      <ThinkingStepImage src="/og.png" caption="Profile card" />
    </ThinkingStep>
    <ThinkingStep icon="globe" label="Reading portfolio"
      status={getStatus(2)} isLast={visibleSteps <= 3}>
      <ThinkingStepDetails
        summary="Explored 4 pages"
        details={[
          'Read about.html',
          'Read projects.html',
          'Read resume.pdf',
          'Read contact.html',
        ]}
      />
    </ThinkingStep>
    <ThinkingStep icon="search" label="Searching recent work"
      status={getStatus(3)} isLast={visibleSteps <= 4}>
      <ThinkingStepSources>
        <ThinkingStepSource>figma.com</ThinkingStepSource>
        <ThinkingStepSource>behance.net</ThinkingStepSource>
        <ThinkingStepSource>google.com</ThinkingStepSource>
      </ThinkingStepSources>
    </ThinkingStep>
    <ThinkingStep icon="brain" label="Analyzing results"
      description="Compiling findings into a summary."
      status={getStatus(4)} isLast={visibleSteps <= 5} />
    <ThinkingStep icon="check" label="Research complete"
      status={getStatus(5)} isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;

export const traceCode = `<script lang="ts">
  import {
    ThinkingSteps, ThinkingStepsHeader, ThinkingStepsContent, ThinkingStep,
  } from '$lib/components/ui/thinking-steps';
</script>

<!-- Reasoning: open while it runs, closed after, until the reader toggles it. -->
<ThinkingSteps running={streaming}>
  <ThinkingStepsHeader meta={streaming ? undefined : '12s'}>
    {streaming ? 'Thinking' : 'Thought'}
  </ThinkingStepsHeader>
  <ThinkingStepsContent>{reasoningText}</ThinkingStepsContent>
</ThinkingSteps>

<!-- Tool calls and sources: the label says the state, meta carries the detail. -->
<ThinkingSteps>
  <ThinkingStepsHeader meta="3 steps">Worked</ThinkingStepsHeader>
  <ThinkingStepsContent>
    <ThinkingStep icon="search" label="Searched the docs" meta="0.4s" />
    <ThinkingStep icon="globe" label="Read the Image component docs" href="https://nextjs.org/docs" />
    <ThinkingStep icon="circle-alert" label="Failed to run pnpm lint" status="error" isLast />
  </ThinkingStepsContent>
</ThinkingSteps>

<!-- A plan known ahead: upcoming steps show, muted. -->
<ThinkingSteps>
  <ThinkingStepsHeader meta="1 of 3 done">Plan</ThinkingStepsHeader>
  <ThinkingStepsContent>
    <ThinkingStep icon="check" label="Replace the imports" />
    <ThinkingStep icon="loader" label="Renaming the props" status="active" />
    <ThinkingStep icon="circle" label="Run the type checker" status="upcoming" isLast />
  </ThinkingStepsContent>
</ThinkingSteps>`;
