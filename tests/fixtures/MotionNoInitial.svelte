<script lang="ts">
	import { motion } from '#lib/motion/index.js';
</script>

<div
	data-testid="box"
	{@attach motion(() => ({
		initial: false,
		animate: { opacity: [0, 1], x: [0, 24] },
		transition: { duration: 10 },
	}))}
>
	box
</div>
