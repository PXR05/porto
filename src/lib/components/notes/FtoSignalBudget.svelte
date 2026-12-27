<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	type ModeId = 'lan' | 'wan' | 'daemon-0' | 'daemon-n';

	const MODES: Array<{ id: ModeId; label: string }> = [
		{ id: 'lan', label: 'LAN send' },
		{ id: 'wan', label: 'WAN send' },
		{ id: 'daemon-0', label: 'Daemon (0 peers)' },
		{ id: 'daemon-n', label: 'Daemon (saved)' }
	];

	let mode = $state<ModeId>('daemon-n');
	let idleHours = $state(8);

	const stats = $derived.by(() => {
		if (mode === 'lan') {
			return { fto: 1, poll: 12, ws: 0 };
		}
		if (mode === 'wan') {
			return { fto: 3, poll: 24, ws: 1 };
		}
		if (mode === 'daemon-0') {
			return { fto: 0, poll: idleHours * 120, ws: 0 };
		}
		return { fto: 1, poll: idleHours * 120, ws: 1 };
	});

	const maxVal = $derived(Math.max(stats.poll, stats.fto, 1));
	const ftoPct = $derived(stats.fto === 0 ? 0 : Math.max(3, (stats.fto / maxVal) * 100));
</script>

<WidgetFrame caption="Worker HTTP requests for FTO versus a 30-second polling client. File bytes never touch the Worker.">
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			{#each MODES as item (item.id)}
				<button
					type="button"
					onclick={() => (mode = item.id)}
					class="border px-2.5 py-1 {mode === item.id
						? 'border-foreground bg-foreground text-background'
						: 'border-border/70 bg-background text-foreground'}"
				>
					{item.label}
				</button>
			{/each}
		</div>

		<span class="font-term_mono text-teal text-xs font-semibold">0 B relayed</span>
	</div>

	{#if mode === 'daemon-0' || mode === 'daemon-n'}
		<label class="block space-y-1.5 text-xs">
			<div class="flex justify-between">
				<span class="text-muted-foreground">Idle window</span>
				<span class="font-term_mono tabular-nums">{idleHours} h</span>
			</div>
			<input type="range" min="1" max="24" step="1" bind:value={idleHours} class="w-full" />
		</label>
	{/if}

	<div class="grid grid-cols-3 gap-2 text-xs">
		<div class="border-border/60 bg-background border px-3 py-2.5">
			<div class="text-muted-foreground text-[11px]">HTTP reqs</div>
			<div class="font-term_mono text-teal mt-0.5 text-lg font-semibold tabular-nums">{stats.fto}</div>
		</div>
		<div class="border-border/60 bg-background border px-3 py-2.5">
			<div class="text-muted-foreground text-[11px]">Open WS</div>
			<div class="font-term_mono text-foreground mt-0.5 text-lg font-semibold tabular-nums">{stats.ws}</div>
		</div>
		<div class="border-border/60 bg-background border px-3 py-2.5">
			<div class="text-muted-foreground text-[11px]">30 s polling</div>
			<div class="font-term_mono text-rust mt-0.5 text-lg font-semibold tabular-nums">
				{stats.poll.toLocaleString()}
			</div>
		</div>
	</div>

	<div class="space-y-2 text-xs">
		<div class="flex items-center gap-3">
			<span class="text-foreground w-16 shrink-0 font-semibold">FTO</span>
			<div class="bg-muted h-2.5 flex-1 overflow-hidden">
				<div class="bg-teal h-full transition-all duration-200" style:width="{ftoPct}%"></div>
			</div>
		</div>
		<div class="flex items-center gap-3">
			<span class="text-muted-foreground w-16 shrink-0">Polling</span>
			<div class="bg-muted h-2.5 flex-1 overflow-hidden">
				<div class="bg-rust/85 h-full w-full"></div>
			</div>
		</div>
	</div>
</WidgetFrame>
