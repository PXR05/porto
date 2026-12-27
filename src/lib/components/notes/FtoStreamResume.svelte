<script lang="ts">
	import { onDestroy } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	type Phase = 'dropped' | 'streaming' | 'done';

	const BLOCKS = 16;
	const STEP_MB = 16;
	const TOTAL_MB = BLOCKS * STEP_MB;

	let phase = $state<Phase>('dropped');
	let filled = $state(9);
	let reused = $state(0);
	let badIdx = $state<number | null>(null);
	let resetOccurred = $state(false);
	let raf = 0;

	function stop() {
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
	}

	function run() {
		if (raf) return;
		phase = 'streaming';
		let last = performance.now();
		function tick(now: number) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			filled = Math.min(BLOCKS, filled + dt * 5);
			if (filled >= BLOCKS) {
				stop();
				phase = 'done';
				return;
			}
			raf = requestAnimationFrame(tick);
		}
		raf = requestAnimationFrame(tick);
	}

	function reconnect() {
		if (phase !== 'dropped') return;
		const count = Math.floor(filled);
		if (badIdx !== null) {
			resetOccurred = true;
			badIdx = null;
			reused = 0;
			filled = 0;
			run();
			return;
		}
		resetOccurred = false;
		reused = count;
		run();
	}

	function drop() {
		stop();
		if (phase === 'streaming') phase = 'dropped';
	}

	function flipByte() {
		if (phase !== 'dropped' || Math.floor(filled) <= 0) return;
		badIdx = badIdx === null ? Math.min(Math.floor(filled) - 1, 5) : null;
	}

	function reset() {
		stop();
		phase = 'dropped';
		filled = 9;
		reused = 0;
		badIdx = null;
		resetOccurred = false;
	}

	onDestroy(() => stop());

	const count = $derived(Math.floor(filled));
	const partHash = $derived(badIdx !== null ? 'e314b90d' : '7f9c2a8e');
</script>

<WidgetFrame caption="Flip a byte in .fto.part before reconnecting to see VerifyPrefixSHA256 reject the prefix and restart at offset 0.">
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={reconnect}
				disabled={phase !== 'dropped'}
				class="border-teal bg-teal text-primary-foreground border px-2.5 py-1 disabled:opacity-40"
			>
				Reconnect
			</button>
			<button
				type="button"
				onclick={drop}
				disabled={phase !== 'streaming'}
				class="border-rust bg-rust text-primary-foreground border px-2.5 py-1 disabled:opacity-40"
			>
				Drop
			</button>
			<button
				type="button"
				onclick={flipByte}
				disabled={phase !== 'dropped'}
				class="border px-2.5 py-1 disabled:opacity-40 {badIdx !== null
					? 'border-rust bg-rust/15 text-rust'
					: 'border-border/70 bg-background text-foreground'}"
			>
				{badIdx !== null ? 'Restore byte' : 'Flip byte'}
			</button>
			<button type="button" onclick={reset} class="text-muted-foreground hover:text-foreground px-1.5 py-1">
				Reset
			</button>
		</div>

		<span class="font-term_mono text-xs tabular-nums {phase === 'done' ? 'text-teal' : 'text-foreground'}">
			{count * STEP_MB} / {TOTAL_MB} MiB
		</span>
	</div>

	<div class="grid grid-cols-8 gap-1 sm:grid-cols-16">
		{#each Array.from({ length: BLOCKS }, (_, i) => i) as i (i)}
			<div
				class="flex h-8 items-center justify-center border text-[11px] font-semibold transition-colors {badIdx === i
					? 'border-rust bg-rust text-primary-foreground'
					: i < reused
						? 'border-foreground/45 bg-foreground/20 text-foreground'
						: i < count
							? 'border-teal bg-teal text-primary-foreground'
							: 'border-border/60 bg-background text-transparent'}"
			>
				{badIdx === i ? '×' : ''}
			</div>
		{/each}
	</div>

	<div class="border-border/60 bg-background flex flex-wrap items-center justify-between gap-2 border px-3 py-2 font-term_mono text-[11px]">
		<span>
			src <span class="text-teal">7f9c2a8e</span> · part
			<span class={badIdx !== null ? 'text-rust' : 'text-teal'}>{partHash}</span>
		</span>
		<span class={badIdx !== null || resetOccurred ? 'text-rust' : 'text-teal'}>
			{#if phase === 'done'}
				renamed -> dataset.tar
			{:else if badIdx !== null}
				prefix mismatch
			{:else if resetOccurred}
				resume_ack offset=0
			{:else if reused > 0}
				resume_ack offset={reused * STEP_MB} MiB
			{:else}
				.dataset.tar.a91f4c02.fto.part
			{/if}
		</span>
	</div>
</WidgetFrame>
