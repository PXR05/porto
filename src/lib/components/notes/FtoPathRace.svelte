<script lang="ts">
	import { onDestroy } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	type ScenarioId = 'lan' | 'upnp' | 'ice' | 'turn';

	const SCENARIOS: Array<{ id: ScenarioId; label: string; result: string; tone: 'teal' | 'rust' }> = [
		{ id: 'lan', label: 'LAN', result: 'Direct LAN · 0x01 · 0 WS', tone: 'teal' },
		{ id: 'upnp', label: 'UPnP', result: 'Direct UPnP · 0x01 · 0 WS', tone: 'teal' },
		{ id: 'ice', label: 'NAT', result: 'ICE P2P · ICEPacketConn', tone: 'teal' },
		{ id: 'turn', label: 'Symmetric', result: 'TURN relay · mTLS 1.3', tone: 'rust' }
	];

	let selectedId = $state<ScenarioId>('lan');
	let elapsed = $state(3.2);
	let raf = 0;

	const MAX_T = 3.2;
	const X0 = 64;
	const X1 = 500;
	const SPAN = X1 - X0;
	const X_WALL = X0 + SPAN * 0.48;
	const X_GRACE = X0 + SPAN * 0.62;

	function stop() {
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
	}

	function play(id: ScenarioId) {
		selectedId = id;
		stop();
		elapsed = 0;
		let last = performance.now();
		function tick(now: number) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			elapsed = Math.min(MAX_T, elapsed + dt * 1.45);
			if (elapsed < MAX_T) {
				raf = requestAnimationFrame(tick);
			} else {
				raf = 0;
			}
		}
		raf = requestAnimationFrame(tick);
	}

	onDestroy(() => stop());

	const scenario = $derived(SCENARIOS.find((item) => item.id === selectedId) ?? SCENARIOS[0]);

	const lanDone = $derived(selectedId === 'lan' && elapsed >= 0.45);
	const upnpDone = $derived(selectedId === 'upnp' && elapsed >= 0.85);
	const wsFired = $derived((selectedId === 'ice' || selectedId === 'turn') && elapsed >= 1.6);
	const iceDone = $derived((selectedId === 'ice' || selectedId === 'turn') && elapsed >= 2.8);

	const lanX = $derived(
		selectedId === 'lan'
			? X0 + Math.min(1, elapsed / 0.45) * SPAN
			: X0 + Math.min(0.48, (elapsed / 0.9) * 0.48) * SPAN
	);

	const upnpX = $derived(
		selectedId === 'upnp'
			? X0 + Math.min(1, elapsed / 0.85) * SPAN
			: selectedId === 'lan'
				? X0 + Math.min(0.32, (elapsed / 0.85) * 0.32) * SPAN
				: X0 + Math.min(0.48, (elapsed / 1.1) * 0.48) * SPAN
	);

	const iceX = $derived(
		selectedId === 'ice' || selectedId === 'turn'
			? elapsed < 1.6
				? X0
				: X0 + Math.min(1, (elapsed - 1.6) / 1.2) * SPAN
			: X0
	);
</script>

<WidgetFrame caption="Packets race across direct lanes first. If neither finishes before the 2 s cutoff, signaling wakes and QUIC runs over ICEPacketConn.">
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			{#each SCENARIOS as item (item.id)}
				<button
					type="button"
					onclick={() => play(item.id)}
					class="border px-2.5 py-1 {selectedId === item.id
						? 'border-foreground bg-foreground text-background'
						: 'border-border/70 bg-background text-foreground'}"
				>
					{item.label}
				</button>
			{/each}
			<button
				type="button"
				onclick={() => play(selectedId)}
				class="text-muted-foreground hover:text-foreground px-1.5 py-1"
			>
				Replay
			</button>
		</div>

		<span class="font-term_mono text-xs font-semibold {scenario.tone === 'rust' ? 'text-rust' : 'text-teal'}">
			{scenario.result}
		</span>
	</div>

	<svg
		viewBox="0 0 560 156"
		class="border-border/60 bg-background w-full border select-none"
		role="img"
		aria-label="Animated FTO transport path race"
	>
		<line
			x1={X_GRACE}
			y1="14"
			x2={X_GRACE}
			y2="136"
			stroke={wsFired ? 'var(--foreground)' : 'var(--border)'}
			stroke-width="1.2"
			stroke-dasharray="3 3"
			opacity={wsFired ? 0.9 : 0.6}
		/>
		<text x={X_GRACE} y="149" text-anchor="middle" fill="var(--muted-foreground)" font-size="9.5">
			2 s WS
		</text>

		{#if selectedId === 'ice' || selectedId === 'turn'}
			<line
				x1={X_WALL}
				y1="24"
				x2={X_WALL}
				y2="88"
				stroke="var(--rust)"
				stroke-width="2"
				opacity="0.75"
			/>
			<text x={X_WALL} y="19" text-anchor="middle" fill="var(--rust)" font-size="9">NAT</text>
		{/if}

		<text x="16" y="42" fill="var(--foreground)" font-size="10.5">LAN</text>
		<line x1={X0} y1="38" x2={X1} y2="38" stroke="var(--border)" stroke-width="1.2" />
		<line
			x1={X0}
			y1="38"
			x2={lanX}
			y2="38"
			stroke={selectedId === 'lan' ? 'var(--teal)' : 'var(--rust)'}
			stroke-width={selectedId === 'lan' ? 2.6 : 1.5}
			opacity={selectedId === 'lan' ? 1 : 0.55}
		/>
		<circle
			cx={lanX}
			cy="38"
			r={lanDone ? 5 : 4}
			fill={selectedId === 'lan' ? 'var(--teal)' : 'var(--rust)'}
		/>

		<text x="16" y="80" fill="var(--foreground)" font-size="10.5">UPnP</text>
		<line x1={X0} y1="76" x2={X1} y2="76" stroke="var(--border)" stroke-width="1.2" />
		<line
			x1={X0}
			y1="76"
			x2={upnpX}
			y2="76"
			stroke={selectedId === 'upnp' ? 'var(--teal)' : selectedId === 'lan' ? 'var(--muted-foreground)' : 'var(--rust)'}
			stroke-width={selectedId === 'upnp' ? 2.6 : 1.5}
			opacity={selectedId === 'upnp' ? 1 : 0.45}
		/>
		<circle
			cx={upnpX}
			cy="76"
			r={upnpDone ? 5 : 4}
			fill={selectedId === 'upnp' ? 'var(--teal)' : selectedId === 'lan' ? 'var(--muted-foreground)' : 'var(--rust)'}
		/>

		<text x="16" y="118" fill="var(--foreground)" font-size="10.5">
			{selectedId === 'turn' ? 'TURN' : 'ICE'}
		</text>
		<line x1={X0} y1="114" x2={X1} y2="114" stroke="var(--border)" stroke-width="1.2" />
		{#if selectedId === 'ice' || selectedId === 'turn'}
			<line
				x1={X0}
				y1="114"
				x2={iceX}
				y2="114"
				stroke={selectedId === 'turn' ? 'var(--rust)' : 'var(--teal)'}
				stroke-width="2.6"
				stroke-dasharray={selectedId === 'turn' ? '5 3' : undefined}
			/>
			<circle
				cx={iceX}
				cy="114"
				r={iceDone ? 5 : 4}
				fill={selectedId === 'turn' ? 'var(--rust)' : 'var(--teal)'}
			/>
		{:else}
			<circle cx={X0} cy="114" r="3.5" fill="var(--border)" />
		{/if}

		<line x1={X1} y1="24" x2={X1} y2="128" stroke="var(--foreground)" stroke-width="1.8" />
		<text x={X1 + 10} y="80" fill="var(--foreground)" font-size="10">Peer</text>
	</svg>
</WidgetFrame>
