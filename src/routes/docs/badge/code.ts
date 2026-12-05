// Ported from mickadesign/fluid-functionalism app/docs/badge/page.tsx @ 033f95e7 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const solidCode = `<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
</script>

<Badge color="violet">Fiction</Badge>
<Badge color="amber">Science</Badge>
<Badge color="green">Philosophy</Badge>
<Badge color="blue">History</Badge>
<Badge color="rose">Poetry</Badge>`;

export const ghostCode = `<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
</script>

<!-- No outline, no side padding, the surrounding text color: for tables. -->
<Badge variant="ghost" color="green">Success</Badge>
<Badge variant="ghost" color="blue">Processing</Badge>
<Badge variant="ghost" color="gray">Pending</Badge>
<Badge variant="ghost" color="red">Failed</Badge>`;

export const dotCode = `<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
</script>

<Badge variant="dot" color="violet">Fiction</Badge>
<Badge variant="dot" color="amber">Science</Badge>
<Badge variant="dot" color="green">Philosophy</Badge>
<Badge variant="dot" color="blue">History</Badge>
<Badge variant="dot" color="rose">Poetry</Badge>`;

export const colorsCode = `<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
</script>

<!-- The app accent, then the Tailwind colors -->
<Badge color="accent">Accent</Badge>
<Badge color="gray">Gray</Badge>
<Badge color="red">Red</Badge>
<Badge color="blue">Blue</Badge>
<Badge color="green">Green</Badge>
<!-- ... and more -->`;
