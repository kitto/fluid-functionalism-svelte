<!-- Ported from mickadesign/fluid-functionalism app/docs/banner/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section waits for the playgrounds
	// (not in version 1).
	import {
		Banner,
		BannerTitle,
		BannerDescription,
		BannerActions,
		BannerAction,
		type BannerStatus,
	} from '#lib/components/ui/banner/index.js';
	import { Confirmation } from '#lib/components/ui/confirmation/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { bannerProps, partProps, actionProps, confirmationProps } from '#lib/docs/api/banner.js';
	import MockPage from './mock-page.svelte';
	import ConfirmationDemo from './confirmation-demo.svelte';
	import {
		statusesCode,
		actionsCode,
		fixedCode,
		iconCode,
		confirmationCode,
		confirmationAiSdkCode,
	} from './code.js';

	const STATUSES: BannerStatus[] = ['default', 'info', 'success', 'warning', 'error'];

	const STATUS_LABEL: Record<BannerStatus, string> = {
		default: 'Default',
		info: 'Info',
		success: 'Success',
		warning: 'Warning',
		error: 'Error',
	};

	const icons = useIcons();
	let fixedKey = $state(0);
</script>

<svelte:head>
	<title>Banner · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Banner"
	slug="banner"
	description="A status message: 1 colored icon, a title, an optional description and up to 3 actions."
>
	<DocSection title="Statuses">
		<p class="text-site-body text-muted-foreground">
			5 statuses, 2 contrasts. Low colors only the icon; high washes the whole banner.
		</p>
		<ComponentPreview code={statusesCode}>
			<div class="grid w-full max-w-[560px] grid-cols-1 gap-x-3 gap-y-5 sm:grid-cols-2">
				{#each ['low', 'high'] as const as contrast (contrast)}
					<div class="flex flex-col gap-2">
						<span class="px-1 text-site-caption text-muted-foreground">
							{contrast === 'low' ? 'Low contrast' : 'High contrast'}
						</span>
						{#each STATUSES as status (status)}
							<Banner {status} {contrast}>
								<BannerTitle>{STATUS_LABEL[status]}</BannerTitle>
							</Banner>
						{/each}
					</div>
				{/each}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Actions">
		<p class="text-site-body text-muted-foreground">
			3 variants. Primary sits at the edge next to a one-line title, and leads under a description.
		</p>
		<ComponentPreview code={actionsCode}>
			<div class="flex w-full max-w-[520px] flex-col gap-3">
				<Banner status="info">
					<BannerTitle>Enjoying Fluid Functionalism?</BannerTitle>
					<BannerActions>
						<BannerAction variant="primary">Star on GitHub</BannerAction>
						<BannerAction>Share</BannerAction>
						<BannerAction variant="ghost">Later</BannerAction>
					</BannerActions>
				</Banner>
				<Banner status="info">
					<BannerTitle>The registry has new components</BannerTitle>
					<BannerDescription>
						Run the install command again to pull the latest versions.
					</BannerDescription>
					<BannerActions>
						<BannerAction variant="primary">Copy command</BannerAction>
						<BannerAction>What's new</BannerAction>
						<BannerAction variant="ghost">Later</BannerAction>
					</BannerActions>
				</Banner>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Fixed">
		<p class="text-site-body text-muted-foreground">
			<code>variant="fixed"</code> runs edge to edge under your header. Scroll the content: the bar stays
			put. Press ✕: it closes and the content slides up.
		</p>
		<ComponentPreview code={fixedCode} onReplay={() => (fixedKey += 1)}>
			{#key fixedKey}
				<div class="w-full max-w-[560px]">
					<MockPage class="h-[300px]">
						<Banner variant="fixed" status="warning" dismissible>
							<BannerTitle>Registry maintenance tonight at 22:00 UTC</BannerTitle>
							<BannerActions>
								<BannerAction>Details</BannerAction>
							</BannerActions>
						</Banner>
					</MockPage>
				</div>
			{/key}
		</ComponentPreview>
	</DocSection>

	<DocSection title="Custom icon">
		<p class="text-site-body text-muted-foreground">
			<code>icon</code> swaps in any icon, drawn in the status color.
		</p>
		<ComponentPreview code={iconCode}>
			<div class="w-full max-w-[520px]">
				<Banner icon={icons.bell}>
					<BannerTitle>3 new components since your last visit</BannerTitle>
				</Banner>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Confirmation">
		<p class="text-site-body text-muted-foreground">
			A banner that asks a yes or no question before something runs, such as an agent's tool call.
			Approve or deny: the buttons give way to the answer in the same slot, and the banner keeps its
			height. It installs as <code>confirmation</code>.
		</p>
		<ComponentPreview code={confirmationCode}>
			<ConfirmationDemo />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Confirmation with the AI SDK">
		<p class="text-site-body text-muted-foreground">
			A tool part with an <code>approval</code> is the question. Answer it with
			<code>addToolApprovalResponse</code> and read the answer back from the same part, so the banner
			stays in the transcript.
		</p>
		<ComponentPreview code={confirmationAiSdkCode}>
			<div class="w-full max-w-[480px]">
				<Confirmation
					icon="search"
					title="Run searchDocs?"
					description="Searches the project documentation."
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference: Banner">
		<PropsTable props={bannerProps} />
	</DocSection>

	<DocSection title="API Reference: Parts">
		<PropsTable props={partProps} />
	</DocSection>

	<DocSection title="API Reference: BannerAction">
		<PropsTable props={actionProps} />
	</DocSection>

	<DocSection title="API Reference: Confirmation">
		<PropsTable props={confirmationProps} />
	</DocSection>
</DocPage>
