// Ported from mickadesign/fluid-functionalism app/docs/banner/page.tsx and confirmation-demo.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const statusesCode = `<script lang="ts">
  import { Banner, BannerTitle } from '$lib/components/ui/banner';
</script>

<!-- status: "default" | "info" | "success" | "warning" | "error" -->
<Banner status="info">
  <BannerTitle>Info</BannerTitle>
</Banner>
<Banner status="info" contrast="high">
  <BannerTitle>Info</BannerTitle>
</Banner>`;

export const actionsCode = `<script lang="ts">
  import {
    Banner,
    BannerTitle,
    BannerDescription,
    BannerActions,
    BannerAction,
  } from '$lib/components/ui/banner';
</script>

<!-- Write primary first: that's the tab order. The banner lays the
     actions out by variant. -->

<!-- Title only: they trail the title, primary at the edge -->
<Banner status="info">
  <BannerTitle>Enjoying Fluid Functionalism?</BannerTitle>
  <BannerActions>
    <BannerAction variant="primary">Star on GitHub</BannerAction>
    <BannerAction>Share</BannerAction>
    <BannerAction variant="ghost">Later</BannerAction>
  </BannerActions>
</Banner>

<!-- With a description: they drop under the text, primary first -->
<Banner status="info">
  <BannerTitle>The registry has new components</BannerTitle>
  <BannerDescription>Run the install command again to pull the latest versions.</BannerDescription>
  <BannerActions>
    <BannerAction variant="primary">Copy command</BannerAction>
    <BannerAction>What's new</BannerAction>
    <BannerAction variant="ghost">Later</BannerAction>
  </BannerActions>
</Banner>`;

export const fixedCode = `<script lang="ts">
  import { Banner, BannerTitle, BannerActions, BannerAction } from '$lib/components/ui/banner';
</script>

<!-- Between the header and the content that scrolls -->
<div class="flex h-dvh flex-col">
  <Header />
  <Banner variant="fixed" status="warning" dismissible>
    <BannerTitle>Registry maintenance tonight at 22:00 UTC</BannerTitle>
    <BannerActions>
      <BannerAction>Details</BannerAction>
    </BannerActions>
  </Banner>
  <main class="flex-1 overflow-y-auto"><!-- page content --></main>
</div>`;

export const iconCode = `<script lang="ts">
  import { Banner, BannerTitle } from '$lib/components/ui/banner';
  import Bell from '@lucide/svelte/icons/bell';
</script>

<Banner icon={Bell}>
  <BannerTitle>3 new components since your last visit</BannerTitle>
</Banner>`;

export const confirmationCode = `<script lang="ts">
  import { Confirmation } from '$lib/components/ui/confirmation';

  let state = $state<'requested' | 'approved' | 'denied'>('requested');
</script>

<Confirmation
  title="Run pnpm build?"
  description="Builds the app into .next. Takes about a minute."
  {state}
  onApprove={() => (state = 'approved')}
  onDeny={() => (state = 'denied')}
/>`;

export const confirmationAiSdkCode = `<script lang="ts">
  import { Chat } from '@ai-sdk/svelte';
  import {
    getToolName,
    isToolUIPart,
    lastAssistantMessageIsCompleteWithApprovalResponses,
  } from 'ai';
  import { Confirmation } from '$lib/components/ui/confirmation';

  const chat = new Chat({
    // Continue the chat once every approval has an answer.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
</script>

<!-- Inside the loop over message.parts. Any tool part that asked: the banner
     stays once answered and shows the answer. -->
{#if isToolUIPart(part) && part.approval}
  {@const { id, approved } = part.approval}
  <Confirmation
    title={\`Run \${getToolName(part)}?\`}
    state={approved == null ? 'requested' : approved ? 'approved' : 'denied'}
    onApprove={() => chat.addToolApprovalResponse({ id, approved: true })}
    onDeny={() => chat.addToolApprovalResponse({ id, approved: false })}
  />
{/if}`;
