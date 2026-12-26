<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	type Stage = 1 | 2 | 3 | 4;

	const STAGES: Array<{ id: Stage; label: string }> = [
		{ id: 1, label: '1. Cache' },
		{ id: 2, label: '2. Resample' },
		{ id: 3, label: '3. Rebuild' },
		{ id: 4, label: '4. Swap' }
	];

	let stage = $state<Stage>(1);
	let failed = $state(false);
	let activeVersion = $state<10 | 11>(10);
	let v11Exists = $state(false);
	let cacheCount = $state('41.2k');
	let statusNote = $state('Ready. API serves v10.');

	function nextStage() {
		if (failed) {
			failed = false;
			statusNote = `Resumed stage ${stage} from checkpoint.`;
			return;
		}
		if (stage >= 4) {
			stage = 1;
			failed = false;
			activeVersion = 10;
			v11Exists = false;
			cacheCount = '41.2k';
			statusNote = 'Reset. API serves v10.';
			return;
		}
		stage = (stage + 1) as Stage;
		if (stage === 2) {
			cacheCount = '65.6k';
			statusNote = 'Cached files hashed. Resampling curves.';
		} else if (stage === 3) {
			statusNote = 'Rebuilding catalog in one transaction.';
		} else if (stage === 4) {
			v11Exists = true;
			activeVersion = 11;
			statusNote = 'Validated v11. Swapped .current to 11.';
		}
	}

	function simulateFailure() {
		if (stage === 4 && activeVersion === 11) {
			statusNote = 'Already published. Use Rollback.';
			return;
		}
		failed = true;
		statusNote =
			stage === 1
				? 'HTTP 403 interrupted fetch. API stays on v10.'
				: stage === 2
					? 'Crash during resample. Checkpoint saved.'
					: 'Validation failed. Transaction rolled back.';
	}

	function rollback() {
		if (activeVersion === 10) return;
		activeVersion = 10;
		failed = false;
		statusNote = 'Swapped .current back to 10.';
	}
</script>

<WidgetFrame caption="Left: data/ directory. Right: snapshot served by the API. Trigger a failure mid-run or roll back .current.">
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={nextStage}
				class="border-teal bg-teal text-primary-foreground border px-2.5 py-1"
			>
				{failed ? 'Resume' : stage >= 4 ? 'Restart' : 'Next stage'}
			</button>
			<button
				type="button"
				onclick={simulateFailure}
				class="border-rust text-rust bg-background border px-2.5 py-1"
			>
				Fail
			</button>
			<button
				type="button"
				onclick={rollback}
				disabled={activeVersion === 10}
				class="border-border/80 bg-background text-foreground border px-2.5 py-1 disabled:opacity-40"
			>
				Rollback
			</button>
		</div>

		<span class="font-term_mono text-xs {activeVersion === 11 ? 'text-teal' : 'text-rust'}">
			API: v{activeVersion}
		</span>
	</div>

	<div class="grid grid-cols-4 gap-1.5 text-center text-xs">
		{#each STAGES as s (s.id)}
			{@const isActive = stage === s.id}
			{@const isDone = stage > s.id || (stage === 4 && s.id === 4 && !failed)}
			<div
				class="font-term_mono border px-2 py-1.5 {isActive && failed
					? 'border-rust bg-rust/10 text-rust'
					: isActive
						? 'border-foreground bg-background text-foreground'
						: isDone
							? 'border-teal/60 bg-teal/5 text-teal'
							: 'border-border/50 bg-background/40 text-muted-foreground'}"
			>
				{s.label}
			</div>
		{/each}
	</div>

	<div class="grid gap-3 text-xs sm:grid-cols-2">
		<div class="border-border/60 bg-background divide-border/40 divide-y border">
			<div class="bg-card/60 flex items-center justify-between px-3 py-2 font-semibold">
				<span>data/</span>
				<span class="font-term_mono text-muted-foreground text-[11px]">DISK</span>
			</div>
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<span>raw_cache/</span>
				<span class="font-term_mono text-muted-foreground text-[11px]">{cacheCount}</span>
			</div>
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<span>measurements.sqlite</span>
				<span class="font-term_mono text-[11px] {failed ? 'text-rust' : 'text-muted-foreground'}">
					{failed ? 'checkpoint' : `stage ${stage}/4`}
				</span>
			</div>
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<span>measurements.sqlite.v10</span>
				<span class="font-term_mono text-teal text-[11px]">immutable</span>
			</div>
			{#if v11Exists}
				<div class="flex items-center justify-between gap-2 px-3 py-2">
					<span>measurements.sqlite.v11</span>
					<span class="font-term_mono text-teal text-[11px]">immutable</span>
				</div>
			{/if}
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<span>measurements.sqlite.current</span>
				<span class="font-term_mono text-foreground text-[11px]">→ {activeVersion}</span>
			</div>
		</div>

		<div class="border-border/60 bg-background divide-border/40 divide-y border">
			<div class="bg-card/60 flex items-center justify-between px-3 py-2 font-semibold">
				<span>Live API</span>
				<span class="font-term_mono text-teal text-[11px]">READ-ONLY</span>
			</div>
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<span class="truncate">measurements.sqlite.v{activeVersion}</span>
				<span class="font-term_mono text-teal text-[11px]">OK</span>
			</div>
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<span>Working DB writes</span>
				<span class="font-term_mono text-muted-foreground text-[11px]">ISOLATED</span>
			</div>
		</div>
	</div>

	<div class="border-border/50 border-t pt-3 text-xs font-semibold {failed ? 'text-rust' : 'text-muted-foreground'}">
		{statusNote}
	</div>
</WidgetFrame>
