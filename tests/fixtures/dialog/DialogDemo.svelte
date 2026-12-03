<!-- Fixture for tests/dialog.test.ts: a dialog as the docs page composes it. -->
<script lang="ts">
	import {
		Dialog,
		DialogTrigger,
		DialogContent,
		DialogHeader,
		DialogFooter,
		DialogTitle,
		DialogDescription,
		DialogClose,
	} from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	let { open, onOpenChange }: { open?: boolean; onOpenChange?: (open: boolean) => void } = $props();
</script>

<Dialog {open} {onOpenChange}>
	<DialogTrigger>
		{#snippet render(props)}<Button {...props}>Open</Button>{/snippet}
	</DialogTrigger>
	<DialogContent data-testid="panel">
		<DialogHeader>
			<DialogTitle>Rename file</DialogTitle>
			<DialogDescription>Pick a new name.</DialogDescription>
		</DialogHeader>
		<DialogFooter>
			<DialogClose>
				{#snippet render(props)}<Button variant="secondary" {...props}>Cancel</Button>{/snippet}
			</DialogClose>
		</DialogFooter>
	</DialogContent>
</Dialog>
