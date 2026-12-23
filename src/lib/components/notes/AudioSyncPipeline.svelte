<script lang="ts">
	import { onDestroy } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	type Track = {
		name: string;
		outName: string;
		tmpName: string;
		size: string;
		status: 'synced' | 'queued' | 'transferring' | 'corrupt';
		pct: number;
	};

	const INITIAL_TRACKS: Track[] = [
		{ name: '01 - Luv(sic).flac', outName: '01 - Luv(sic).opus', tmpName: '.conv.91c4.syncpixel.opus', size: '5.8M', status: 'synced', pct: 100 },
		{ name: '02 - Feather.flac', outName: '02 - Feather.opus', tmpName: '.conv.a7f2.syncpixel.opus', size: '4.1M', status: 'transferring', pct: 48 },
		{ name: '03 - Horizon.flac', outName: '03 - Horizon.opus', tmpName: '.conv.3b8e.syncpixel.opus', size: '6.3M', status: 'queued', pct: 0 },
		{ name: '04 - Reflection.flac', outName: '04 - Reflection.opus', tmpName: '.conv.d205.syncpixel.opus', size: '3.9M', status: 'queued', pct: 0 }
	];

	let tracks = $state<Track[]>(structuredClone(INITIAL_TRACKS));
	let strategy = $state<'atomic' | 'naive'>('atomic');
	let running = $state(false);
	let unplugged = $state(false);
	let activeIdx = $state(1);
	let statusNote = $state('Paused at 48% on 02 - Feather.opus. Yank USB or resume.');
	let raf = 0;

	function stopLoop() {
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
		running = false;
	}

	function startLoop() {
		if (raf || unplugged) return;
		running = true;
		let last = performance.now();
		function tick(now: number) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const cur = tracks[activeIdx];
			if (!cur) {
				stopLoop();
				statusNote = 'Sync complete. All committed tracks verified in manifest.';
				return;
			}
			if (cur.status === 'synced' || cur.status === 'corrupt') {
				if (activeIdx < tracks.length - 1) {
					activeIdx += 1;
				} else {
					stopLoop();
					statusNote = tracks.some((t) => t.status === 'corrupt')
						? 'Sync finished with a corrupt track left on disk.'
						: 'Sync complete. All committed tracks verified in manifest.';
					return;
				}
			} else {
				cur.status = 'transferring';
				cur.pct = Math.min(100, cur.pct + dt * 36);
				if (cur.pct >= 100) {
					cur.status = 'synced';
					statusNote =
						strategy === 'atomic'
							? `Sync() + rename: ${cur.tmpName} → ${cur.outName}`
							: `Closed ${cur.outName}`;
					if (activeIdx < tracks.length - 1) {
						activeIdx += 1;
					} else {
						stopLoop();
						return;
					}
				}
			}
			raf = requestAnimationFrame(tick);
		}
		raf = requestAnimationFrame(tick);
	}

	function resetPipeline() {
		stopLoop();
		tracks = structuredClone(INITIAL_TRACKS);
		unplugged = false;
		activeIdx = 1;
		statusNote = 'Paused at 48% on 02 - Feather.opus. Yank USB or resume.';
	}

	function toggleCable() {
		if (unplugged) {
			unplugged = false;
			const cur = tracks[activeIdx];
			if (strategy === 'atomic' && cur?.status === 'transferring') {
				cur.pct = 0;
				statusNote = `Reattached: swept ${cur.tmpName}, re-queued ${cur.outName}.`;
			} else if (strategy === 'naive' && cur?.status === 'corrupt') {
				statusNote = `Reattached: ${cur.outName} already exists, so the broken file was skipped.`;
				activeIdx = Math.min(tracks.length - 1, activeIdx + 1);
			}
			startLoop();
			return;
		}

		stopLoop();
		unplugged = true;
		const cur = tracks[activeIdx];
		if (cur?.status === 'transferring') {
			if (strategy === 'naive') {
				cur.status = 'corrupt';
				statusNote = `Disconnected at ${Math.round(cur.pct)}%. Truncated ${cur.outName} stays on disk.`;
			} else {
				statusNote = `Disconnected at ${Math.round(cur.pct)}%. Only ${cur.tmpName} exists, which the DAP ignores.`;
			}
		}
	}

	onDestroy(() => stopLoop());

	const sdEntries = $derived(tracks.filter((t) => t.status !== 'queued'));
	const dapEntries = $derived(
		tracks.filter(
			(t) =>
				t.status === 'synced' ||
				t.status === 'corrupt' ||
				(strategy === 'naive' && t.status === 'transferring')
		)
	);
</script>

<WidgetFrame
	caption="Left: raw SD card directory. Right: what the player actually indexes. Yank USB mid-transfer to see what stays behind."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={() => {
					strategy = 'atomic';
					resetPipeline();
				}}
				class="border px-2.5 py-1 {strategy === 'atomic'
					? 'border-teal bg-teal text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				Atomic rename
			</button>
			<button
				type="button"
				onclick={() => {
					strategy = 'naive';
					resetPipeline();
				}}
				class="border px-2.5 py-1 {strategy === 'naive'
					? 'border-rust bg-rust text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				Direct write
			</button>
		</div>

		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={() => (running ? stopLoop() : startLoop())}
				disabled={unplugged}
				class="border-border/70 bg-background text-foreground border px-2.5 py-1 disabled:opacity-40"
			>
				{running ? 'Pause' : 'Resume'}
			</button>
			<button
				type="button"
				onclick={toggleCable}
				class="border px-2.5 py-1 {unplugged
					? 'border-teal bg-teal text-primary-foreground'
					: 'border-rust bg-rust text-primary-foreground'}"
			>
				{unplugged ? 'Reattach' : 'Yank USB'}
			</button>
			<button
				type="button"
				onclick={resetPipeline}
				class="text-muted-foreground hover:text-foreground px-1.5 py-1"
			>
				Reset
			</button>
		</div>
	</div>

	<div class="grid gap-3 text-xs sm:grid-cols-2">
		<div class="border-border/60 bg-background divide-border/40 divide-y border">
			<div class="bg-card/60 flex items-center justify-between px-3 py-2 font-semibold">
				<span>/Music/Nujabes/</span>
				<span class="font-term_mono text-[11px] {unplugged ? 'text-rust' : 'text-teal'}">
					{unplugged ? 'UNMOUNTED' : '9F4A-2C11'}
				</span>
			</div>
			{#each sdEntries as t}
				<div class="flex items-center justify-between gap-2 px-3 py-2">
					<span
						class="truncate {t.status === 'corrupt'
							? 'text-rust font-semibold'
							: t.status === 'transferring' && strategy === 'atomic'
								? 'text-muted-foreground'
								: 'text-foreground'}"
					>
						{t.status === 'transferring' && strategy === 'atomic' ? t.tmpName : t.outName}
					</span>
					<span
						class="font-term_mono shrink-0 text-[11px] font-semibold tabular-nums {t.status === 'corrupt'
							? 'text-rust'
							: t.status === 'synced'
								? 'text-teal'
								: 'text-foreground'}"
					>
						{t.status === 'synced' ? t.size : `${Math.round(t.pct)}%`}
					</span>
				</div>
			{/each}
		</div>

		<div class="border-border/60 bg-background divide-border/40 divide-y border">
			<div class="bg-card/60 flex items-center justify-between px-3 py-2 font-semibold">
				<span>DAP Index</span>
				<span class="font-term_mono text-muted-foreground text-[11px]">
					{dapEntries.length} TRACK{dapEntries.length === 1 ? '' : 'S'}
				</span>
			</div>
			{#each dapEntries as t}
				<div class="flex items-center justify-between gap-2 px-3 py-2">
					<span class="truncate {t.status === 'corrupt' ? 'text-rust font-semibold' : 'text-foreground'}">
						{t.outName}
					</span>
					<span
						class="font-term_mono shrink-0 px-1.5 py-0.5 text-[11px] font-semibold {t.status === 'corrupt'
							? 'bg-rust text-primary-foreground'
							: t.status === 'synced'
								? 'text-teal'
								: 'text-mustard'}"
					>
						{t.status === 'corrupt' ? 'ERR: EOF' : t.status === 'transferring' ? 'PARTIAL' : 'OK'}
					</span>
				</div>
			{/each}
		</div>
	</div>

	<div class="border-border/50 border-t pt-3 text-xs font-semibold {unplugged || tracks.some((t) => t.status === 'corrupt') ? 'text-rust' : 'text-muted-foreground'}">
		{statusNote}
	</div>
</WidgetFrame>
